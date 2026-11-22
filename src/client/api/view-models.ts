import { useMemo } from "react";
import type {
  ArtificialAnalysisModel,
  ClosedReleaseEntry,
  CodingAgentEntry,
  CursorBenchEntry,
  DecisionIndexEntry,
  HallucinationRankingEntry,
  NewsCategory,
  NewsItem,
  OpenRouterRankEntry,
  OpenSourceModelEntry,
} from "@/shared/types";
import { buildHallucinationRankings } from "@/shared/utils/hallucination";
import { normalizeHomeDashboard, type NormalizedHomeDashboard } from "./decode/payload";
import { listStateOf, settledListStateOf, type ListState } from "./list-state";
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
  const state = listStateOf<ArtificialAnalysisModel>(query, "artificialIndex", enabled);
  return { query, state };
}

export function useSuspenseArtificialRankingsState(): ListState<ArtificialAnalysisModel> {
  const query = qArtificialList.useSuspense();
  return settledListStateOf<ArtificialAnalysisModel>(query.data, "artificialIndex");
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

const OPEN_ROUTER_LABEL = "openRouterRankings";

export function useOpenRouterRankings(enabled = true) {
  const query = qOpenRouterList.use(enabled);
  const state = listStateOf<OpenRouterRankEntry>(query, OPEN_ROUTER_LABEL, enabled);
  return { query, state };
}

export function useSuspenseOpenRouterRankings(): ListState<OpenRouterRankEntry> {
  const query = qOpenRouterList.useSuspense();
  return settledListStateOf<OpenRouterRankEntry>(query.data, OPEN_ROUTER_LABEL);
}

export function useSuspenseOpenSourceModelsState(): ListState<OpenSourceModelEntry> {
  const query = qOpenSourceModelsList.useSuspense();
  return settledListStateOf<OpenSourceModelEntry>(query.data, "openSourceModels");
}

export function useSuspenseOpenSourceModelState(id: string): ListState<OpenSourceModelEntry> {
  const query = qOpenSourceModelById(id).useSuspense();
  return settledListStateOf<OpenSourceModelEntry>(query.data, "openSourceModels");
}

export function useDecisionIndex(enabled = true) {
  const query = qDecisionIndex.use(enabled);
  const state = listStateOf<DecisionIndexEntry>(query, "decisionIndex", enabled);
  return { query, state };
}

export function useSuspenseDecisionIndexState(): ListState<DecisionIndexEntry> {
  const query = qDecisionIndex.useSuspense();
  return settledListStateOf<DecisionIndexEntry>(query.data, "decisionIndex");
}

export function useSuspenseClosedReleasesState(): ListState<ClosedReleaseEntry> {
  const query = qClosedReleasesList.useSuspense();
  return settledListStateOf<ClosedReleaseEntry>(query.data, "closedReleases");
}

export function useSuspenseNewsState(category: NewsCategory): ListState<NewsItem> {
  const query = qNewsByCategory(category).useSuspense();
  return settledListStateOf<NewsItem>(query.data, `news:${category}`);
}

export function useAllOpenSourceModels(enabled = true) {
  const query = qOpenSourceModelsList.use(enabled);
  const state = listStateOf<OpenSourceModelEntry>(query, "openSourceModels", enabled);
  return { query, state };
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

export function useSuspenseCursorBenchState(): ListState<CursorBenchEntry> {
  const query = qCursorBench.useSuspense();
  return settledListStateOf<CursorBenchEntry>(query.data, "cursorBench");
}

export function useSuspenseCodingAgentRankings(): ListState<CodingAgentEntry> {
  const query = qCodingAgentRankings.useSuspense();
  return settledListStateOf<CodingAgentEntry>(query.data, "codingAgentRankings");
}
