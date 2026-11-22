import { raceAbort } from "@/server/util/abort";
import { ClientAbortError } from "@/server/api/errors";
import { errMsg } from "@/shared/utils";
import { logger, type Logger } from "@/server/api/logger";
import { refreshFailureCooldown, shouldCoolDown } from "./failure-cooldown";
import { sharedInflight, sharedReads } from "./inflight";
import { l1TtlFor, sharedL1, type MemoryEntry } from "./l1";
import { pickFreshestStale, type StaleBudget, type StaleCandidate } from "./stale";
import { TierStore } from "./tier-store";
import { flushCacheStats, noteCacheStat, resetCacheStats } from "./stats";
import type { DecodedEnvelope } from "./envelope";
import type { CacheResult, CacheScope } from "./types";
import type { KvStore } from "./kv";
import { RefreshRunner } from "./refresh";

export function resetModuleCachesForTests(): void {
  sharedL1.clear();
  sharedInflight.clear();
  sharedReads.clear();
  refreshFailureCooldown.clear();
  resetCacheStats();
}

interface CacheOptions {
  callerSignal?: AbortSignal;
  onDetach?: (work: Promise<unknown>) => void;
  log?: Logger;
}

type Loader<T> = () => Promise<{ data: T; ttl?: number }>;

interface Miss<T> {
  vk: string;
  ttl: number;
  fn: Loader<T>;
  mem: MemoryEntry<T> | undefined;
  kvHit: DecodedEnvelope<T> | undefined;
  kv: KvStore | undefined;
  scope: CacheScope | undefined;
}

function serveBodyOf(scope: CacheScope | undefined): boolean {
  return scope?.serveBody !== false;
}

export class CacheService {
  private tier: TierStore;
  private refreshRunner: RefreshRunner;
  private callerSignal?: AbortSignal;
  private onDetach?: (work: Promise<unknown>) => void;
  private log: Logger;

  constructor(
    private kv: KvStore | undefined,
    version: string,
    opts?: CacheOptions,
  ) {
    this.tier = new TierStore(version, sharedL1, opts?.onDetach, opts?.log);
    this.refreshRunner = new RefreshRunner(this.tier);
    this.callerSignal = opts?.callerSignal;
    this.onDetach = opts?.onDetach;
    this.log = opts?.log ?? logger;
  }

  private freshResult<T>(entry: MemoryEntry<T>, serveBody: boolean): CacheResult<T> {
    return { value: entry.d, degraded: false, body: serveBody ? entry.s : undefined, producedAt: entry.f };
  }

  private usableStale<T>(miss: Miss<T>, budget: StaleBudget): StaleCandidate<T> | undefined {
    const includeBody = serveBodyOf(miss.scope);
    const candidates: StaleCandidate<T>[] = [];
    if (miss.kvHit) {
      candidates.push({
        value: miss.kvHit.env.d,
        expiresAt: miss.kvHit.env.e,
        storedTtl: miss.kvHit.env.t,
        storedAt: miss.kvHit.env.f,
        body: includeBody ? miss.kvHit.body : undefined,
      });
    }
    if (miss.mem) {
      candidates.push({
        value: miss.mem.d,
        expiresAt: miss.mem.e,
        storedTtl: miss.mem.t,
        storedAt: miss.mem.f,
        body: includeBody ? miss.mem.s : undefined,
      });
    }
    const capOf = miss.scope?.staleCapMs;
    const capFor = (candidate: StaleCandidate<T>): number | undefined => capOf?.(candidate.value);
    return pickFreshestStale(candidates, budget, capFor);
  }

  private async refreshOrStale<T>(miss: Miss<T>): Promise<CacheResult<T>> {
    const { vk, ttl, fn, kv } = miss;
    const serveBody = serveBodyOf(miss.scope);
    const fresher = sharedL1.get<T>(vk);
    if (fresher !== undefined && fresher.e > Date.now()) {
      noteCacheStat("l1Hits");
      return this.freshResult(fresher, serveBody);
    }
    const degraded = refreshFailureCooldown.isFailing(vk);
    if (this.onDetach) {
      const stale = this.usableStale(miss, "swr");
      if (stale) {
        noteCacheStat("cacheMisses");
        noteCacheStat("staleServed");
        const refresh = this.refreshRunner.run(vk, ttl, fn, kv, serveBody).catch((err: unknown) => {
          if (shouldCoolDown(err)) refreshFailureCooldown.noteRefreshFailure(vk, err);
        });
        try {
          this.onDetach(refresh);
        } catch (err) {
          this.log("warn", `[cache] onDetach callback failed: ${errMsg(err)}`);
        }
        return { value: stale.value, degraded, body: stale.body, producedAt: stale.storedAt };
      }
    }
    try {
      noteCacheStat("cacheMisses");
      const refreshed = await this.refreshRunner.run(vk, ttl, fn, kv, serveBody);
      return { value: refreshed.value, degraded: false, body: refreshed.body, producedAt: refreshed.producedAt };
    } catch (err) {
      const stale = this.usableStale(miss, "fallback");
      if (!stale) throw err;
      noteCacheStat("staleServed");
      return { value: stale.value, degraded: true, body: stale.body, producedAt: stale.storedAt };
    }
  }

  async withTtlResult<T>(k: string, ttl: number, fn: Loader<T>, scope?: CacheScope): Promise<CacheResult<T>> {
    const signal = this.callerSignal;
    if (!signal) return this.withTtlInner(k, ttl, fn, scope);
    if (signal.aborted) throw new ClientAbortError(`Client aborted request for ${k}`);
    const work = this.withTtlInner(k, ttl, fn, scope);
    return raceAbort(
      work,
      signal,
      () => new ClientAbortError(`Client aborted request for ${k}`),
      () => this.onDetach?.(work.then(undefined, () => {})),
    );
  }

  private async withTtlInner<T>(
    k: string,
    ttl: number,
    fn: Loader<T>,
    scope: CacheScope | undefined,
  ): Promise<CacheResult<T>> {
    const now = Date.now();
    try {
      const kv = this.kv;
      const vk = this.tier.vk(k);
      const serveBody = serveBodyOf(scope);
      const mem = sharedL1.get<T>(vk);
      if (mem && mem.e > now) {
        noteCacheStat("l1Hits");
        return this.freshResult(mem, serveBody);
      }
      const hit = kv ? await this.tier.getVersioned<T>(kv, k) : undefined;
      if (hit && hit.env.e > now) {
        const fresher = sharedL1.get<T>(vk);
        if (fresher !== undefined && fresher.e > now && fresher.f > hit.env.f) {
          noteCacheStat("l1Hits");
          return this.freshResult(fresher, serveBody);
        }
        noteCacheStat("kvHits");
        const retained = serveBody ? hit.body : undefined;
        sharedL1.set(vk, hit.env.d, l1TtlFor(hit.env.e - now), hit.bytes, hit.env.t, hit.env.f, retained);
        return { value: hit.env.d, degraded: false, body: retained, producedAt: hit.env.f };
      }
      return this.refreshOrStale({ vk, ttl, fn, mem, kvHit: hit, kv, scope });
    } finally {
      flushCacheStats(this.log);
    }
  }
}
