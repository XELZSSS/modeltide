import { INFLIGHT_HANG_GUARD_MS } from "@/server/upstream/timeouts";
import { UpstreamError } from "@/server/api/errors";
import { noteCacheStat } from "./stats";
import { refreshFailureCooldown, shouldCoolDown } from "./failure-cooldown";
import { sharedInflight } from "./inflight";
import type { KvStore } from "./kv";
import type { TierStore } from "./tier-store";

interface RefreshResult<T> {
  value: T;
  body: string | undefined;
  producedAt: number;
}

export class RefreshRunner {
  constructor(private tier: TierStore) {}

  async run<T>(
    vk: string,
    ttl: number,
    fn: () => Promise<{ data: T; ttl?: number }>,
    kv: KvStore | undefined,
    serveBody: boolean,
  ): Promise<RefreshResult<T>> {
    const existing = sharedInflight.get<RefreshResult<T>>(vk);
    if (existing) return existing;
    refreshFailureCooldown.throwIfCooling(vk);

    let p!: Promise<RefreshResult<T>>;
    const work = (async (): Promise<RefreshResult<T>> => {
      noteCacheStat("refreshes");
      const { data, ttl: t } = await fn();
      refreshFailureCooldown.noteRefreshSuccess(vk);
      const owner = sharedInflight.get(vk);
      if (owner !== p) return { value: data, body: undefined, producedAt: Date.now() };
      const stored = await this.tier.storeCurrent(kv, vk, data, t ?? ttl, serveBody);
      return { value: data, body: stored.body, producedAt: stored.producedAt };
    })();

    let hangGuardReject: (err: unknown) => void = () => {};
    const hangGuard = new Promise<never>((_, reject) => {
      hangGuardReject = reject;
    });
    p = sharedInflight.insert(vk, Promise.race([work, hangGuard]));
    p.then(undefined, () => {});

    const hangTimer = setTimeout(() => {
      sharedInflight.release(vk, p);
      hangGuardReject(
        new UpstreamError(`Upstream refresh timed out (inflight guard) for ${vk}`, { timeout: true, watchdog: true }),
      );
    }, INFLIGHT_HANG_GUARD_MS);

    try {
      return await p;
    } catch (err) {
      if (shouldCoolDown(err)) refreshFailureCooldown.record(vk, err);
      throw err;
    } finally {
      clearTimeout(hangTimer);
      sharedInflight.release(vk, p);
    }
  }
}
