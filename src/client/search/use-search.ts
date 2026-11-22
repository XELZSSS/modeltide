import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from "vue";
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

interface SearchState {
  results: ComputedRef<SearchResult[]>;
  isPending: ComputedRef<boolean>;
  isError: ComputedRef<boolean>;
  error: ComputedRef<Error | null>;
  partial: ComputedRef<boolean>;
}

export function useSearchAllRankings(
  searchTerm: MaybeRefOrGetter<string>,
  opts?: { defer?: MaybeRefOrGetter<boolean>; warm?: MaybeRefOrGetter<boolean> },
): SearchState {
  const baseEnabled = computed(() => toValue(searchTerm).trim().length >= MIN_QUERY);
  const warmEnabled = computed(() => toValue(opts?.warm) === true && baseEnabled.value);
  const enabled = computed(() => warmEnabled.value || (baseEnabled.value && toValue(opts?.defer) !== true));
  const artificialQ = useArtificialRankings(enabled);
  const openSourceQ = useAllOpenSourceModels(enabled);
  const orQ = useOpenRouterRankings(enabled);
  const decisionQ = useDecisionIndex(enabled);

  const hallucinationRankings = useHallucinationRankings(() => artificialQ.state.value.items, enabled);

  const sources = {
    aa: computed<SourceConfig>(() =>
      defineSource(artificialQ.state.value.items, SEARCH_FIELDS.aa, (m) => ({
        id: m.id,
        name: m.name,
        source: "modelRankings",
        score: m.intelligence_index,
        scoreLabel: "intelligenceIndex",
        provider: m.model_creators?.name || null,
        link: detailLink("modelRankings", modelId(m)),
      })),
    ),
    or: computed<SourceConfig>(() =>
      defineSource(orQ.state.value.items, SEARCH_FIELDS.or, (e) => ({
        id: e.id,
        name: e.name,
        source: "openRouterRankings",
        score: null,
        scoreLabel: null,
        provider: e.creator || null,
        link: detailLink("openRouterRankings", e.id),
      })),
    ),
    os: computed<SourceConfig>(() =>
      defineSource(openSourceQ.state.value.items, SEARCH_FIELDS.os, (e) => ({
        id: e.id,
        name: e.id,
        source: "openSourceRankings",
        score: null,
        scoreLabel: null,
        provider: e.author || null,
        link: detailLink("openSourceRankings", e.id),
      })),
    ),
    hall: computed<SourceConfig>(() =>
      defineSource(hallucinationRankings.value, SEARCH_FIELDS.hall, (e) => ({
        id: e.id,
        name: e.model,
        source: "hallucinationRankings",
        score: e.omniscienceIndex,
        scoreLabel: "omniscienceIndex",
        provider: null,
        link: detailLink("hallucinationRankings", modelId(e)),
      })),
    ),
    decision: computed<SourceConfig>(() =>
      defineSource(decisionQ.state.value.items, SEARCH_FIELDS.decision, (c) => ({
        id: c.id,
        name: c.name,
        source: "decisionRankings",
        score: c.index,
        scoreLabel: "decisionIndex",
        provider: c.creator || null,
        link: detailLink("decisionRankings", c.id),
      })),
    ),
  };

  const results = computed(() => {
    const needle = foldSearchStr(toValue(searchTerm));
    if (!enabled.value || !baseEnabled.value || !needle) return [];
    return rankSearchHits([
      ...collect(sources.aa.value, needle),
      ...collect(sources.or.value, needle),
      ...collect(sources.os.value, needle),
      ...collect(sources.hall.value, needle),
      ...collect(sources.decision.value, needle),
    ]);
  });

  const error = computed(() =>
    enabled.value
      ? (artificialQ.state.value.error ??
        openSourceQ.state.value.error ??
        orQ.state.value.error ??
        decisionQ.state.value.error)
      : null,
  );

  return {
    results,
    isPending: computed(
      () =>
        enabled.value &&
        (artificialQ.state.value.pending ||
          openSourceQ.state.value.pending ||
          orQ.state.value.pending ||
          decisionQ.state.value.pending),
    ),
    isError: computed(() => error.value !== null),
    error,
    partial: computed(
      () =>
        artificialQ.state.value.partial ||
        openSourceQ.state.value.partial ||
        orQ.state.value.partial ||
        decisionQ.state.value.partial,
    ),
  };
}
