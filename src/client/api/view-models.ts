import { useMemo } from "react";
import type { ArtificialAnalysisModel, HallucinationRankingEntry, NewsCategory } from "@/shared/types";
import { buildHallucinationRankings } from "@/shared/utils/hallucination";
import { normalizeHomeDashboard, type NormalizedHomeDashboard } from "./payload";
import { qHomeDashboard, qNewsByCategory } from "./query/catalog";

interface SuspenseHomeDashboard {
  data: NormalizedHomeDashboard;
  updatedAt: number;
}

export function useSuspenseHomeDashboard(): SuspenseHomeDashboard {
  const query = qHomeDashboard.useSuspense();
  const data = useMemo(() => normalizeHomeDashboard(query.data), [query.data]);
  return { data, updatedAt: query.dataUpdatedAt };
}

export function useSuspenseNewsState(category: NewsCategory) {
  return qNewsByCategory(category).useSuspenseListState("news:" + category);
}

export function useHallucinationRankings(
  models: readonly ArtificialAnalysisModel[],
  enabled = true,
): HallucinationRankingEntry[] {
  return useMemo(
    () => (enabled && models.length > 0 ? buildHallucinationRankings(models as ArtificialAnalysisModel[]) : []),
    [models, enabled],
  );
}
