import { useMemo } from "react";
import {
  useAllOpenSourceModels,
  useArtificialRankings,
  useDecisionIndex,
  useHallucinationRankings,
  useOpenRouterRankings,
} from "@/client/api/view-models";
import type { SearchResult } from "@/client/search/types";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import { foldSearchStr } from "@/client/search/match";
import { defineSource, collect, detailLink, rankSearchHits, type SourceConfig } from "@/client/search/search-rank";
import { modelId } from "@/shared/utils/models";

export const MIN_QUERY = 2;

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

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

  const artificialQ = useArtificialRankings(enabled);
  const openSourceQ = useAllOpenSourceModels(enabled);
  const orQ = useOpenRouterRankings(enabled);
  const decisionQ = useDecisionIndex(enabled);

  const artificialItems = artificialQ.state.items;
  const openSourceItems = openSourceQ.state.items;
  const orItems = orQ.state.items;
  const decisionItems = decisionQ.state.items;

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
    ? (artificialQ.state.error ?? openSourceQ.state.error ?? orQ.state.error ?? decisionQ.state.error)
    : null;

  return {
    results,
    isPending:
      enabled &&
      (artificialQ.state.pending || openSourceQ.state.pending || orQ.state.pending || decisionQ.state.pending),
    isError: error !== null,
    error,
    partial: artificialQ.state.partial || openSourceQ.state.partial || orQ.state.partial || decisionQ.state.partial,
  };
}
