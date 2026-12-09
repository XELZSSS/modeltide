import { useMemo } from "react";
import type { ArtificialAnalysisModel, HallucinationRankingEntry, NewsCategory } from "@/shared/types";
import { buildHallucinationRankings } from "@/shared/utils/hallucination";
import { normalizeHomeDashboard, type NormalizedHomeDashboard } from "./decode/payload";
import type { ListState } from "./query/list-state";
import {
  qArtificialList,
  qClosedReleasesList,
  qCodingAgentRankings,
  qCursorBench,
  qDecisionIndex,
  qHomeDashboard,
  qNewsByCategory,
  qOpenSourceModelById,
  qOpenSourceModelsList,
  qOpenRouterList,
} from "./query/catalog";

export function useArtificialRankings(enabled = true) {
  const query = qArtificialList.use(enabled);
  return { query, state: qArtificialList.toListState(query, enabled) };
}

export function useSuspenseArtificialRankingsState(): ListState<ArtificialAnalysisModel> {
  return qArtificialList.useSuspenseListState();
}

interface SuspenseHomeDashboard {
  data: NormalizedHomeDashboard;
  updatedAt: number;
}

export function useSuspenseHomeDashboard(): SuspenseHomeDashboard {
  const query = qHomeDashboard.useSuspense();
  const data = useMemo(() => normalizeHomeDashboard(query.data), [query.data]);
  return { data, updatedAt: query.dataUpdatedAt };
}

export function useOpenRouterRankings(enabled = true) {
  const query = qOpenRouterList.use(enabled);
  return { query, state: qOpenRouterList.toListState(query, enabled) };
}

export function useSuspenseOpenRouterRankings() {
  return qOpenRouterList.useSuspenseListState();
}

export function useSuspenseOpenSourceModelsState() {
  return qOpenSourceModelsList.useSuspenseListState();
}

export function useSuspenseOpenSourceModelState(id: string) {
  return qOpenSourceModelById(id).useSuspenseListState();
}

export function useDecisionIndex(enabled = true) {
  const query = qDecisionIndex.use(enabled);
  return { query, state: qDecisionIndex.toListState(query, enabled) };
}

export function useSuspenseDecisionIndexState() {
  return qDecisionIndex.useSuspenseListState();
}

export function useSuspenseClosedReleasesState() {
  return qClosedReleasesList.useSuspenseListState();
}

export function useSuspenseNewsState(category: NewsCategory) {
  return qNewsByCategory(category).useSuspenseListState("news:" + category);
}

export function useAllOpenSourceModels(enabled = true) {
  const query = qOpenSourceModelsList.use(enabled);
  return { query, state: qOpenSourceModelsList.toListState(query, enabled) };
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

export function useSuspenseCursorBenchState() {
  return qCursorBench.useSuspenseListState();
}

export function useSuspenseCodingAgentRankings() {
  return qCodingAgentRankings.useSuspenseListState();
}
