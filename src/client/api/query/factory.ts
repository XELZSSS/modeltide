import { useQuery, useSuspenseQuery, type UseQueryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { ONE_DAY, PARTIAL_FAIL_TTL_MS, THIRTY_MINUTES, apiPaths, ttlFor } from "@/shared/config";
import type { ApiDomain, PayloadOf } from "@/shared/contract";
import type { SourcePayload } from "@/shared/types";
import { isPartialPayload } from "@/shared/types/payload";
import { fetcher } from "../transport/client";
import { partialPollInterval } from "./partial-poll";
import { listStateOf, settledListStateOf, type ListQueryLike, type ListState } from "./list-state";

type RawPayload<D extends ApiDomain> = SourcePayload<PayloadOf<D>>;

type ElementOf<T> = T extends readonly (infer E)[] ? E : never;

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
    refetchInterval: (q) => partialPollInterval(q, isPartialData, partialRefetchMs),
    staleTime: (q) => staleTimeFor(q.state.data),
    gcTime: residentMs,
  } satisfies UseQueryOptions<RawPayload<D>, Error>;

  type Element = ElementOf<PayloadOf<D>>;
  const toListState = (query: ListQueryLike, enabled = true, label: string = domain): ListState<Element> =>
    listStateOf<Element>(query, label, enabled);
  const toSettledListState = (data: unknown, label: string = domain): ListState<Element> =>
    settledListStateOf<Element>(data, label);

  return {
    key,
    queryFn,
    options,
    domain,
    toListState,
    toSettledListState,
    use: (enabled = true) => useQuery<RawPayload<D>, Error>({ ...options, enabled }),
    useListState: (enabled = true) => toListState(useQuery<RawPayload<D>, Error>({ ...options, enabled }), enabled),
    useSuspense: () => useSuspenseQuery<RawPayload<D>, Error>(options),
    useSuspenseListState: (label?: string) =>
      toSettledListState(useSuspenseQuery<RawPayload<D>, Error>(options).data, label),
    prefetch: (client: QueryClient) => client.prefetchQuery(options),
  };
}
