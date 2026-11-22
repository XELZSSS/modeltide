export const ONE_MINUTE = 60_000;
export const ONE_HOUR = 60 * ONE_MINUTE;
export const ONE_DAY = 24 * ONE_HOUR;
export const FIVE_MINUTES = 5 * ONE_MINUTE;
export const FIFTEEN_MINUTES = 15 * ONE_MINUTE;
export const THIRTY_MINUTES = 30 * ONE_MINUTE;
export const DEFAULT_TTL_MS = THIRTY_MINUTES;
export const NEWS_TTL_MS = ONE_HOUR;
export const SLOW_TTL_MS = 2 * ONE_HOUR;
export const STATIC_TTL_MS = 6 * ONE_HOUR;
export const PARTIAL_FAIL_TTL_MS = 15 * ONE_MINUTE;

export function ttlFor(partial: boolean, normalTtl: number = DEFAULT_TTL_MS): number {
  if (!partial) return normalTtl;
  return Math.min(normalTtl, Math.max(PARTIAL_FAIL_TTL_MS, Math.floor(normalTtl / 6)));
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isRetiredRankEntry(expiresAt: string | null, today: string = todayIso()): boolean {
  return expiresAt != null && expiresAt <= today;
}

export function servedRankEntries<T extends { expiresAt: string | null }>(
  entries: T[],
  today: string = todayIso(),
): T[] {
  return entries.filter((entry) => !isRetiredRankEntry(entry.expiresAt, today));
}
