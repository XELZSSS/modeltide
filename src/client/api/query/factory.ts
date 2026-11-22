import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { ONE_DAY, PARTIAL_FAIL_TTL_MS, THIRTY_MINUTES, apiPaths, ttlFor } from "@/shared/config";
import type { ApiDomain, PayloadOf } from "@/shared/contract";
import type { SourcePayload } from "@/shared/types";
import { isPartialPayload } from "@/shared/types/payload";
import { fetcher } from "../transport/client";
import { partialPollInterval } from "./partial-poll";

type RawPayload<D extends ApiDomain> = SourcePayload<PayloadOf<D>>;

const QUERY_DEFAULTS = {
  ttlMs: THIRTY_MINUTES,
  gcTimeMs: THIRTY_MINUTES,
  gcTimeMultiplier: 3,
  maxGcTimeMs: ONE_DAY,
} as const;

interface ApiQueryOptions {
  ttl?: number;
  missTtlMs?: number;
  partialRefetchMs?: number;
  isPartialData?: (data: unknown) => boolean;
  query?: Record<string, string>;
}

export function createApiQuery<D extends ApiDomain>(
  domain: D,
  key: readonly (string | number)[],
  opts: ApiQueryOptions = {},
) {
  const { ttl, missTtlMs, partialRefetchMs = PARTIAL_FAIL_TTL_MS, isPartialData = isPartialPayload, query } = opts;
  const path = query ? `${apiPaths[domain]}?${new URLSearchParams(query)}` : apiPaths[domain];
  const queryFn = fetcher<PayloadOf<D>>(path);
  const ttlMs = ttl ?? QUERY_DEFAULTS.ttlMs;
  const staleTimeFor = (payload: RawPayload<D> | undefined): number => {
    if (payload === undefined) return ttlMs;
    if (missTtlMs !== undefined && Array.isArray(payload.data) && payload.data.length === 0) return missTtlMs;
    return isPartialData(payload) ? ttlFor(true, ttlMs) : ttlMs;
  };
  const residentMs = Math.min(
    Math.max(ttlMs * QUERY_DEFAULTS.gcTimeMultiplier, QUERY_DEFAULTS.gcTimeMs),
    QUERY_DEFAULTS.maxGcTimeMs,
  );
  const options = {
    queryKey: key,
    queryFn,
    refetchInterval: (q: { queryKey: readonly unknown[]; state: unknown }) =>
      partialPollInterval(
        q as unknown as {
          queryKey: readonly unknown[];
          state: { data: unknown; dataUpdateCount: number; errorUpdateCount: number };
        },
        isPartialData,
        partialRefetchMs,
      ),
    staleTime: (q: { state: { data: RawPayload<D> | undefined } }) => staleTimeFor(q.state.data),
    gcTime: residentMs,
  } as const;

  return {
    key,
    queryFn,
    options,
    use: (enabled = true) => useQuery<RawPayload<D>, Error>({ ...options, enabled }),
    useSuspense: () => useSuspenseQuery<RawPayload<D>, Error>(options),
    prefetch: (client: QueryClient) => client.prefetchQuery(options),
  };
}
