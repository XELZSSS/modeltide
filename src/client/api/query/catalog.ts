import {
  FIVE_MINUTES,
  NEWS_TTL_MS,
  ONE_MINUTE,
  OPEN_SOURCE_MODELS_DEFAULTS,
  SLOW_TTL_MS,
  STATIC_TTL_MS,
  queryKeys,
} from "@/shared/config";
import { openSourceModelsQueryString } from "@/shared/query-schemas";
import { createApiQuery } from "./factory";
import { LruCache } from "@/client/utils/lru";
import type { NewsCategory } from "@/shared/types";

export const qArtificialList = createApiQuery("artificialIndex", queryKeys.artificialIndex);

export const qOpenRouterList = createApiQuery("openRouterRankings", queryKeys.openRouterRankings);

export const qHomeDashboard = createApiQuery("homeDashboard", queryKeys.homeDashboard, {
  ttl: FIVE_MINUTES,
  partialRefetchMs: ONE_MINUTE,
});

const OPEN_SOURCE_SORT = OPEN_SOURCE_MODELS_DEFAULTS.sort;

export const qOpenSourceModelsList = createApiQuery("openSourceModels", queryKeys.openSourceModels(OPEN_SOURCE_SORT), {
  ttl: SLOW_TTL_MS,
  query: openSourceModelsQueryString(OPEN_SOURCE_SORT),
});

function memoQuery<K extends string, T>(max: number, create: (key: K) => T): (input: K) => T {
  const cache = new LruCache<K, T>(max);
  return (input: K) => cache.get(input) ?? cache.set(input, create(input));
}

type NewsQuery = ReturnType<typeof createApiQuery<"news">>;

export const qNewsByCategory: (category: NewsCategory) => NewsQuery = memoQuery(8, (category): NewsQuery =>
  createApiQuery("news", queryKeys.news(category), {
    ttl: NEWS_TTL_MS,
    query: { category },
  }),
);

export const qClosedReleasesList = createApiQuery("closedReleases", queryKeys.closedReleases, {
  ttl: STATIC_TTL_MS,
});

type OpenSourceModelQuery = ReturnType<typeof createApiQuery<"openSourceModels">>;

export const qOpenSourceModelById: (id: string) => OpenSourceModelQuery = memoQuery(64, (id): OpenSourceModelQuery =>
  createApiQuery("openSourceModels", queryKeys.openSourceModels(OPEN_SOURCE_SORT, id), {
    ttl: FIVE_MINUTES,
    missTtlMs: ONE_MINUTE,
    query: openSourceModelsQueryString(OPEN_SOURCE_SORT, id),
  }),
);

export const qDecisionIndex = createApiQuery("decisionIndex", queryKeys.decisionIndex);

export const qCursorBench = createApiQuery("cursorBench", queryKeys.cursorBench, {
  ttl: STATIC_TTL_MS,
});

export const qCodingAgentRankings = createApiQuery("codingAgentRankings", queryKeys.codingAgentRankings);
