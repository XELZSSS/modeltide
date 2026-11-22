import { ONE_MINUTE } from "@/shared/config/time";
import type { Logger } from "@/server/api/logger";
import { throttleGate } from "@/server/util/throttle";

const STATS_LOG_INTERVAL_MS = 30 * ONE_MINUTE;

const statsLogGate = throttleGate(STATS_LOG_INTERVAL_MS);

const ZERO_STATS = {
  l1Hits: 0,
  kvHits: 0,
  cacheMisses: 0,
  staleServed: 0,
  refreshes: 0,
  kvReads: 0,
  kvReadsCoalesced: 0,
  kvWrites: 0,
  kvReadFailures: 0,
} satisfies Record<string, number>;

type CacheStats = Record<keyof typeof ZERO_STATS, number>;

const cacheStats: CacheStats = { ...ZERO_STATS };

const STAT_KEYS = Object.keys(ZERO_STATS) as (keyof CacheStats)[];

export function resetCacheStats(): void {
  Object.assign(cacheStats, ZERO_STATS);
}

export function noteCacheStat(key: keyof CacheStats): void {
  cacheStats[key] += 1;
}

export function flushCacheStats(log: Logger): void {
  if (!statsLogGate.open()) return;
  let total = 0;
  for (const key of STAT_KEYS) total += cacheStats[key];
  if (total === 0) return;
  log("info", "[cache] window", { ...cacheStats });
  resetCacheStats();
}
