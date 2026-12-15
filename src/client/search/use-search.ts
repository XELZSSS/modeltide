import { useMemo } from "react";
import { qArtificialList, qDecisionIndex, qOpenRouterList, qOpenSourceModelsList } from "@/client/api/query/catalog";
import { useHallucinationRankings } from "@/client/api/view-models";
import type { SearchResult } from "@/client/search/types";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import { foldSearchStr } from "@/client/search/match";
import { defineSource, collect, detailLink, rankSearchHits, type SourceConfig } from "@/client/search/search-rank";
import { modelId } from "@/shared/utils/models";
import { valueOf, type Getter } from "@/client/utils/getter";

export const MIN_QUERY = 2;

interface SearchState {
  results: SearchResult[];
  isPending: boolean;
  isError: boolean;
  error: Error | null;
  partial: boolean;
}

export function useSearchAllRankings(
  searchTerm: Getter<string>,
  opts?: { defer?: Getter<boolean>; warm?: Getter<boolean> },
): SearchState {
  const term = valueOf(searchTerm);
  const defer = opts?.defer;
  const warm = opts?.warm;
  const baseEnabled = term.trim().length >= MIN_QUERY;
  const warmEnabled = warm !== undefined && valueOf(warm) === true && baseEnabled;
  const enabled = warmEnabled || (baseEnabled && !(defer !== undefined && valueOf(defer) === true));

  const artificialState = qArtificialList.useListState(enabled);
  const openSourceState = qOpenSourceModelsList.useListState(enabled);
  const orState = qOpenRouterList.useListState(enabled);
  const decisionState = qDecisionIndex.useListState(enabled);

  const artificialItems = artificialState.items;
  const openSourceItems = openSourceState.items;
  const orItems = orState.items;
  const decisionItems = decisionState.items;

  const hallucinationRankings = useHallucinationRankings(artificialItems, enabled);

  const sources = useMemo(
    (): Record<"aa" | "or" | "os" | "hall" | "decision", SourceConfig> => ({
      aa: defineSource(artificialItems, SEARCH_FIELDS.aa, (m) => ({
        id: m.id,
        name: m.name,
        source: "modelRankings",
        score: m.intelligence_index,
        scoreLabel: "intelligenceIndex",
        provider: m.model_creators?.name || null,
        link: detailLink("modelRankings", modelId(m)),
      })),
      or: defineSource(orItems, SEARCH_FIELDS.or, (e) => ({
        id: e.id,
        name: e.name,
        source: "openRouterRankings",
        score: null,
        scoreLabel: null,
        provider: e.creator || null,
        link: detailLink("openRouterRankings", e.id),
      })),
      os: defineSource(openSourceItems, SEARCH_FIELDS.os, (e) => ({
        id: e.id,
        name: e.id,
        source: "openSourceRankings",
        score: null,
        scoreLabel: null,
        provider: e.author || null,
        link: detailLink("openSourceRankings", e.id),
      })),
      hall: defineSource(hallucinationRankings, SEARCH_FIELDS.hall, (e) => ({
        id: e.id,
        name: e.model,
        source: "hallucinationRankings",
        score: e.omniscienceIndex,
        scoreLabel: "omniscienceIndex",
        provider: null,
        link: detailLink("hallucinationRankings", modelId(e)),
      })),
      decision: defineSource(decisionItems, SEARCH_FIELDS.decision, (c) => ({
        id: c.id,
        name: c.name,
        source: "decisionRankings",
        score: c.index,
        scoreLabel: "decisionIndex",
        provider: c.creator || null,
        link: detailLink("decisionRankings", c.id),
      })),
    }),
    [artificialItems, orItems, openSourceItems, hallucinationRankings, decisionItems],
  );

  const results = useMemo(() => {
    const needle = foldSearchStr(term);
    if (!enabled || !baseEnabled || !needle) return [];
    return rankSearchHits([
      ...collect(sources.aa, needle),
      ...collect(sources.or, needle),
      ...collect(sources.os, needle),
      ...collect(sources.hall, needle),
      ...collect(sources.decision, needle),
    ]);
  }, [term, enabled, baseEnabled, sources]);

  const error = enabled
    ? (artificialState.error ?? openSourceState.error ?? orState.error ?? decisionState.error)
    : null;

  return {
    results,
    isPending:
      enabled && (artificialState.pending || openSourceState.pending || orState.pending || decisionState.pending),
    isError: error !== null,
    error,
    partial: artificialState.partial || openSourceState.partial || orState.partial || decisionState.partial,
  };
}
