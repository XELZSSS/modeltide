import { beforeEach, describe, expect, it, vi } from "vitest";
import { ONE_DAY, ONE_MINUTE } from "@/shared/config/time";
import { UpstreamError } from "@/server/api/errors";
import {
  CACHE_ENTRY_KV_TTL_S,
  L1_FALLBACK_TTL_MS,
  L1_RESIDENT_BYTES_FACTOR,
  L1_TTL_CAP_MS,
  MEMORY_CACHE_MAX_BYTES,
} from "./config";
import type { KvStore } from "./kv";
import { CacheService, resetModuleCachesForTests } from "./service";
import { l1TtlFor, sharedL1 } from "./l1";
import { maxStaleMs } from "./stale";
import { TierStore } from "./tier-store";

describe("store", () => {
  const STORE_VERSION = "v-test";
  const MAX_STALE_EXTRA_MS = 60 * 60_000;

  const storeSilentLog = (): void => {};

  const PAYLOAD = { n: 1 };
  const SERIALIZED_PAYLOAD = JSON.stringify(PAYLOAD);

  const UNUSABLE_TTLS = [0, -1, Number.NaN, Number.POSITIVE_INFINITY];

  interface StoreSeedEntry {
    value: string;
    metadata?: unknown;
  }

  interface PutCall {
    key: string;
    value: string;
    expirationTtl?: number;
    metadata?: unknown;
  }

  const UNDECODABLE_ENTRIES: Record<string, StoreSeedEntry> = {
    "v-test:bad-json": { value: "{not json", metadata: { e: Date.now() + ONE_MINUTE, t: ONE_MINUTE } },
    "v-test:no-meta": { value: SERIALIZED_PAYLOAD },
  };
  const UNDECODABLE_KEYS = ["bad-json", "no-meta"];

  function storeFakeKv(seed: Record<string, StoreSeedEntry> = {}) {
    const data = new Map<string, StoreSeedEntry>(Object.entries(seed));
    const puts: PutCall[] = [];
    const kv: KvStore = {
      async getWithMetadata(key: string): Promise<{ value: string | null; metadata: unknown }> {
        const entry = data.get(key);
        return entry ? { value: entry.value, metadata: entry.metadata ?? null } : { value: null, metadata: null };
      },
      async put(key: string, value: string, options?: { expirationTtl?: number; metadata?: unknown }): Promise<void> {
        puts.push({ key, value, expirationTtl: options?.expirationTtl, metadata: options?.metadata });
        data.set(key, { value, metadata: options?.metadata });
      },
    };
    return { kv, data, puts };
  }

  function store(version = STORE_VERSION, onDetach?: (work: Promise<unknown>) => void): TierStore {
    return new TierStore(version, sharedL1, onDetach, storeSilentLog);
  }

  function kvTier() {
    const { kv, puts } = storeFakeKv();
    return { kv, puts, tier: store() };
  }

  async function storedPuts(ttl: number, key = "k1"): Promise<PutCall[]> {
    const { kv, puts, tier } = kvTier();
    await tier.storeCurrent(kv, tier.vk(key), PAYLOAD, ttl);
    return puts;
  }

  beforeEach(() => {
    resetModuleCachesForTests();
  });

  describe("TierStore.storeCurrent", () => {
    it("writes the payload body and expiry metadata under the versioned key and mirrors it into L1", async () => {
      const before = Date.now();
      const puts = await storedPuts(ONE_MINUTE);

      expect(puts).toHaveLength(1);
      expect(puts[0]!.key).toBe("v-test:k1");
      expect(JSON.parse(puts[0]!.value)).toEqual({ n: 1 });
      const meta = puts[0]!.metadata as { e: number; t: number };
      expect(meta.t).toBeGreaterThanOrEqual(ONE_MINUTE);
      expect(meta.t).toBeLessThanOrEqual(Math.round(ONE_MINUTE * 1.1));
      expect(Math.abs(meta.e - before - meta.t)).toBeLessThanOrEqual(5);

      const expectedTtl = Math.min(Math.max(Math.ceil((meta.t + maxStaleMs(meta.t)) / 1000), 60), CACHE_ENTRY_KV_TTL_S);
      expect(puts[0]!.expirationTtl).toBe(expectedTtl);

      const l1 = sharedL1.get<{ n: number }>("v-test:k1");
      expect(l1?.d).toEqual({ n: 1 });
      expect(l1?.s).toBe(puts[0]!.value);
      expect(l1!.e - before).toBeLessThanOrEqual(L1_TTL_CAP_MS);
    });

    it("keeps the write memory-only when no KV binding is configured", async () => {
      const tier = store();
      await tier.storeCurrent(undefined, tier.vk("k-mem"), { n: 2 }, ONE_MINUTE);
      expect(sharedL1.get<{ n: number }>("v-test:k-mem")?.d).toEqual({ n: 2 });
    });

    it("hands the KV write to onDetach instead of awaiting it when a detacher is installed", async () => {
      const { kv, data } = storeFakeKv();
      const detached: Promise<unknown>[] = [];
      const tier = store(STORE_VERSION, (work) => detached.push(work));

      await tier.storeCurrent(kv, tier.vk("k-detached"), { n: 3 }, ONE_MINUTE);
      expect(detached).toHaveLength(1);
      await Promise.all(detached);
      expect(JSON.parse(data.get("v-test:k-detached")!.value)).toEqual({ n: 3 });
    });
  });

  describe("TierStore.getVersioned", () => {
    it.each(UNDECODABLE_KEYS)("reports a miss for the %s entry instead of throwing", async (k) => {
      const { kv } = storeFakeKv(UNDECODABLE_ENTRIES);
      await expect(store().getVersioned(kv, k)).resolves.toBeUndefined();
    });

    it("decodes a valid entry, returning the parsed value and the exact response body", async () => {
      const body = JSON.stringify({ n: 7 });
      const { kv } = storeFakeKv({ "v-test:good": { value: body, metadata: { e: 1234, t: ONE_MINUTE, f: 5678 } } });
      const hit = await store().getVersioned<{ n: number }>(kv, "good");
      expect(hit?.env).toEqual({ d: { n: 7 }, e: 1234, t: ONE_MINUTE, f: 5678 });
      expect(hit?.body).toBe(body);
      expect(hit?.bytes).toBe(body.length);
    });
  });

  describe("maxStaleMs", () => {
    it("returns min(2 * ttl + 1h, 24h) and the bare 1h window for an unusable ttl", () => {
      expect(maxStaleMs(ONE_MINUTE)).toBe(2 * ONE_MINUTE + MAX_STALE_EXTRA_MS);
      expect(maxStaleMs(60 * ONE_MINUTE)).toBe(2 * 60 * ONE_MINUTE + MAX_STALE_EXTRA_MS);
      expect(maxStaleMs(ONE_DAY)).toBe(ONE_DAY);
      for (const ttl of UNUSABLE_TTLS) expect(maxStaleMs(ttl)).toBe(MAX_STALE_EXTRA_MS);
    });
  });

  describe("l1TtlFor", () => {
    it("caps the L1 TTL at 15 minutes and defaults an unusable ttl to 1 minute", () => {
      expect(l1TtlFor(30_000)).toBe(30_000);
      expect(l1TtlFor(L1_TTL_CAP_MS)).toBe(L1_TTL_CAP_MS);
      expect(l1TtlFor(ONE_DAY)).toBe(L1_TTL_CAP_MS);
      for (const ttl of UNUSABLE_TTLS) expect(l1TtlFor(ttl)).toBe(L1_FALLBACK_TTL_MS);
    });
  });

  describe("sharedL1.set", () => {
    it("refuses a single entry whose resident size exceeds MEMORY_CACHE_MAX_BYTES", () => {
      const residentBudget = MEMORY_CACHE_MAX_BYTES / L1_RESIDENT_BYTES_FACTOR;

      expect(
        sharedL1.set("v-test:too-big", { n: 1 }, ONE_MINUTE, residentBudget + 1, ONE_MINUTE, Date.now(), "{}"),
      ).toBe(false);
      expect(sharedL1.get("v-test:too-big")).toBeUndefined();

      expect(sharedL1.set("v-test:at-limit", { n: 1 }, ONE_MINUTE, residentBudget, ONE_MINUTE, Date.now(), "{}")).toBe(
        true,
      );
      expect(sharedL1.get<{ n: number }>("v-test:at-limit")?.d).toEqual({ n: 1 });
    });
  });
});

describe("service", () => {
  const SVC_VERSION = "svc-test";
  const svcSilentLog = (): void => {};

  interface SvcSeedEntry {
    value: string;
    metadata: unknown;
  }

  function svcFakeKv(seed: Record<string, SvcSeedEntry> = {}) {
    const data = new Map<string, SvcSeedEntry>(Object.entries(seed));
    const stats = { gets: 0, puts: 0 };
    const kv: KvStore = {
      async getWithMetadata(key: string): Promise<{ value: string | null; metadata: unknown }> {
        stats.gets += 1;
        const entry = data.get(key);
        return entry ? { value: entry.value, metadata: entry.metadata } : { value: null, metadata: null };
      },
      async put(key: string, value: string, options?: { metadata?: unknown }): Promise<void> {
        stats.puts += 1;
        data.set(key, { value, metadata: options?.metadata });
      },
    };
    return { kv, data, stats };
  }

  function entryOf(value: unknown, expiresAt: number, ttl: number = ONE_MINUTE): SvcSeedEntry {
    return { value: JSON.stringify(value), metadata: { e: expiresAt, t: ttl, f: expiresAt - ttl } };
  }

  function delivered(value: unknown, degraded = false) {
    return { value, degraded, body: JSON.stringify(value), producedAt: expect.any(Number) };
  }

  function service(kv?: KvStore, opts?: { onDetach?: (work: Promise<unknown>) => void }) {
    return new CacheService(kv, SVC_VERSION, { ...opts, log: svcSilentLog });
  }

  function gatedLoader(value: unknown) {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const fn = vi.fn(async () => {
      await gate;
      return { data: value, ttl: ONE_MINUTE };
    });
    return { fn, release };
  }

  function loaderOf(value: unknown) {
    return vi.fn(async () => ({ data: value, ttl: ONE_MINUTE }));
  }

  function failingLoader(err: unknown) {
    return vi.fn(async () => {
      throw err;
    });
  }

  function kvService(opts?: { onDetach?: (work: Promise<unknown>) => void }) {
    const { kv, stats } = svcFakeKv();
    return { stats, cache: service(kv, opts) };
  }

  function staleKv(key: string, value: unknown) {
    return svcFakeKv({ [`${SVC_VERSION}:${key}`]: entryOf(value, Date.now() - 1_000) });
  }

  function detachSink() {
    const detached: Promise<unknown>[] = [];
    return { detached, onDetach: (work: Promise<unknown>) => detached.push(work) };
  }

  const UPSTREAM_DOWN = "upstream down";

  beforeEach(() => {
    resetModuleCachesForTests();
  });

  describe("CacheService.withTtlResult", () => {
    it("runs the loader once and serves the second call from L1", async () => {
      const { stats, cache } = kvService();
      const fn = loaderOf({ n: 1 });

      await expect(cache.withTtlResult("warm", ONE_MINUTE, fn)).resolves.toEqual(delivered({ n: 1 }));
      await expect(cache.withTtlResult("warm", ONE_MINUTE, fn)).resolves.toEqual(delivered({ n: 1 }));

      expect(fn).toHaveBeenCalledTimes(1);
      expect(stats.gets).toBe(1);
    });

    it("serves an unexpired KV entry without calling the loader and backfills L1 with the same body", async () => {
      const { kv } = svcFakeKv({ [`${SVC_VERSION}:kv-hit`]: entryOf({ n: 2 }, Date.now() + ONE_MINUTE) });
      const cache = service(kv);
      const fn = vi.fn(async () => ({ data: { n: 99 } }));
      await expect(cache.withTtlResult("kv-hit", ONE_MINUTE, fn)).resolves.toEqual(delivered({ n: 2 }));
      expect(fn).not.toHaveBeenCalled();
      const l1 = sharedL1.get<{ n: number }>(`${SVC_VERSION}:kv-hit`);
      expect(l1?.d).toEqual({ n: 2 });
      expect(l1?.s).toBe(JSON.stringify({ n: 2 }));
    });

    it("falls back to a stale copy inside maxStaleMs and surfaces the refresh error otherwise", async () => {
      const stale = staleKv("stale", { n: 3 });
      const fn = failingLoader(new Error(UPSTREAM_DOWN));
      await expect(service(stale.kv).withTtlResult("stale", ONE_MINUTE, fn)).resolves.toEqual(
        delivered({ n: 3 }, true),
      );
      expect(fn).toHaveBeenCalledTimes(1);

      const ttl = ONE_MINUTE;
      const tooStale = svcFakeKv({
        [`${SVC_VERSION}:too-stale`]: entryOf({ n: 4 }, Date.now() - maxStaleMs(ttl) - 5_000, ttl),
      });
      const boom = new UpstreamError("refresh failed", { status: 503 });
      await expect(service(tooStale.kv).withTtlResult("too-stale", ttl, failingLoader(boom))).rejects.toBe(boom);

      const cold = new Error(UPSTREAM_DOWN);
      await expect(kvService().cache.withTtlResult("cold", ONE_MINUTE, failingLoader(cold))).rejects.toBe(cold);
    });

    it("coalesces two concurrent refreshes of the same key into a single loader call", async () => {
      const { cache } = kvService();
      const { fn, release } = gatedLoader({ n: 5 });

      const first = cache.withTtlResult("shared", ONE_MINUTE, fn);
      const second = cache.withTtlResult("shared", ONE_MINUTE, fn);
      release();
      const [a, b] = await Promise.all([first, second]);

      expect(fn).toHaveBeenCalledTimes(1);
      expect(a).toEqual(delivered({ n: 5 }));
      expect(b).toEqual(delivered({ n: 5 }));
    });

    it("does not call the loader again inside the failure-cooldown window", async () => {
      const { cache } = kvService();
      const boom = new UpstreamError("upstream exploded", { retryable: true });
      const fn = failingLoader(boom);

      await expect(cache.withTtlResult("cool", ONE_MINUTE, fn)).rejects.toBe(boom);
      await expect(cache.withTtlResult("cool", ONE_MINUTE, fn)).rejects.toMatchObject({
        name: "UpstreamError",
        message: expect.stringContaining("failure cooldown"),
      });

      expect(fn).toHaveBeenCalledTimes(1);
    });

    it("serves stale immediately and refreshes in the background when onDetach is provided", async () => {
      const key = `${SVC_VERSION}:bg`;
      const { kv, data } = staleKv("bg", { n: 8 });
      const { detached, onDetach } = detachSink();
      const cache = service(kv, { onDetach });
      const fn = loaderOf({ n: 9 });

      await expect(cache.withTtlResult("bg", ONE_MINUTE, fn)).resolves.toEqual(delivered({ n: 8 }));
      expect(detached.length).toBeGreaterThanOrEqual(1);

      await vi.waitFor(() => {
        expect(JSON.parse(data.get(key)!.value)).toEqual({ n: 9 });
      });
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
