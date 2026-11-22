import { CONTRACT_VERSION } from "@/shared/config/cache-version.gen.ts";

export const BROWSER_NO_STORE_HEADER = "no-store, max-age=0";
export const CDN_NO_STORE_HEADER = "no-store";

export interface CacheSpec {
  browser: string;
  cdn: string;
}

export interface CacheDurations {
  browserMaxAgeS: number;
  cdnMaxAgeS: number;
  swrCapS: number;
  staleIfErrorS?: number;
}

const STALE_IF_ERROR_S = 86_400;
const MAX_TTL_HEADER_S = 30 * 60;
const FALLBACK_TTL_HEADER_S = 60;
const BROWSER_MIN_MAX_AGE_S = 30;
const BROWSER_TTL_DIVISOR = 2;
const SWR_HEADER_CAP_S = 300;

export const SHORTEST_CACHE_DURATIONS: CacheDurations = {
  browserMaxAgeS: 30,
  cdnMaxAgeS: 60,
  swrCapS: 60,
};

export function cacheDurationsForTtl(ttlMs: number): CacheDurations {
  const source = Number.isFinite(ttlMs) && ttlMs > 0 ? Math.floor(ttlMs / 1000) : FALLBACK_TTL_HEADER_S;
  const cdnMaxAgeS = Math.min(source, MAX_TTL_HEADER_S);
  return {
    browserMaxAgeS: Math.max(BROWSER_MIN_MAX_AGE_S, Math.floor(cdnMaxAgeS / BROWSER_TTL_DIVISOR)),
    cdnMaxAgeS,
    swrCapS: SWR_HEADER_CAP_S,
    staleIfErrorS: STALE_IF_ERROR_S,
  };
}

export function renderCacheSpec(durations: CacheDurations): CacheSpec {
  const swr = Math.min(durations.cdnMaxAgeS, durations.swrCapS);
  const staleIfError = durations.staleIfErrorS === undefined ? "" : `, stale-if-error=${durations.staleIfErrorS}`;
  return {
    browser: `public, max-age=${durations.browserMaxAgeS}`,
    cdn: `public, max-age=${durations.cdnMaxAgeS}, stale-while-revalidate=${swr}${staleIfError}`,
  };
}

export function renderPartialCacheSpec(durations: CacheDurations): CacheSpec {
  return renderCacheSpec({
    ...durations,
    browserMaxAgeS: Math.min(durations.browserMaxAgeS, SHORTEST_CACHE_DURATIONS.browserMaxAgeS),
    cdnMaxAgeS: Math.min(durations.cdnMaxAgeS, SHORTEST_CACHE_DURATIONS.cdnMaxAgeS),
    swrCapS: Math.min(durations.swrCapS, SHORTEST_CACHE_DURATIONS.swrCapS),
  });
}

const CONTRACT_VERSION_HEADER = "X-Contract-Version";

const WEAK_ETAG_PREFIX_RE = /^W\//;

interface EtagVariant {
  rows?: number;
  partial?: boolean;
}

export function payloadEtag(fetchedAt: string, variant: EtagVariant): string {
  const rows = variant.rows === undefined ? "" : `-${variant.rows}`;
  const partial = variant.partial === true ? "-p" : "";
  return `W/"${fetchedAt}${rows}${partial}"`;
}

export function ifNoneMatchSatisfied(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const target = etag.replace(WEAK_ETAG_PREFIX_RE, "");
  return ifNoneMatch.split(",").some((candidate) => {
    const tag = candidate.trim();
    return tag === "*" || tag.replace(WEAK_ETAG_PREFIX_RE, "") === target;
  });
}

export function applyApiHeaders(h: Headers): void {
  h.set(CONTRACT_VERSION_HEADER, CONTRACT_VERSION);
}
