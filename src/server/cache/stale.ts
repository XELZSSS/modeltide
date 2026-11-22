import { ONE_DAY, ONE_MINUTE } from "@/shared/config";

const STALE_WINDOW_MS = ONE_DAY;
const MAX_STALE_EXTRA_MS = 60 * ONE_MINUTE;

const SWR_STALE_EXTRA_MS = 60 * ONE_MINUTE;

export type StaleBudget = "swr" | "fallback";

export interface StaleCandidate<T> {
  value: T;
  expiresAt: number;
  storedTtl: number;
  storedAt: number;
  body?: string;
}

export function maxStaleMs(ttl: number): number {
  if (!Number.isFinite(ttl) || ttl <= 0) return MAX_STALE_EXTRA_MS;
  return Math.min(2 * ttl + MAX_STALE_EXTRA_MS, STALE_WINDOW_MS);
}

function staleLimitMs(storedTtl: number, budget: StaleBudget, capMs?: number): number {
  const base = budget === "swr" ? storedTtl + SWR_STALE_EXTRA_MS : maxStaleMs(storedTtl);
  return capMs == null ? base : Math.min(capMs, base);
}

export function pickFreshestStale<T>(
  candidates: readonly StaleCandidate<T>[],
  budget: StaleBudget,
  capFor?: (candidate: StaleCandidate<T>) => number | undefined,
): StaleCandidate<T> | undefined {
  const now = Date.now();
  let freshest: StaleCandidate<T> | undefined;
  for (const candidate of candidates) {
    if (now - candidate.expiresAt > staleLimitMs(candidate.storedTtl, budget, capFor?.(candidate))) continue;
    if (freshest === undefined || candidate.expiresAt > freshest.expiresAt) freshest = candidate;
  }
  return freshest;
}
