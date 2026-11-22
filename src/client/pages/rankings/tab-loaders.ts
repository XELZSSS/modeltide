import type { ComponentType } from "react";
import {
  qArtificialList,
  qCodingAgentRankings,
  qCursorBench,
  qDecisionIndex,
  qOpenRouterList,
  qOpenSourceModelsList,
} from "@/client/api/query/catalog";
import type { Prefetchable } from "@/client/router/route-meta";
import type { RankingTabId } from "@/client/nav/nav-config";

export const RANKING_TAB_DEFS: Record<
  RankingTabId,
  { readonly load: () => Promise<{ default: ComponentType }>; readonly queries: readonly Prefetchable[] }
> = {
  modelRankings: { load: () => import("./model-rankings-tab"), queries: [qArtificialList] },
  openRouterRankings: { load: () => import("./open-router-tab"), queries: [qOpenRouterList] },
  openSourceRankings: { load: () => import("./open-source-tab"), queries: [qOpenSourceModelsList] },
  hallucinationRankings: { load: () => import("./hallucination-rankings-tab"), queries: [qArtificialList] },
  decisionRankings: { load: () => import("./decision-rankings-tab"), queries: [qDecisionIndex] },
  providerCompare: { load: () => import("./provider-compare-tab"), queries: [qArtificialList] },
  cursorBenchRankings: { load: () => import("./cursorbench-rankings-tab"), queries: [qCursorBench] },
  codingAgentRankings: { load: () => import("./coding-agent-rankings-tab"), queries: [qCodingAgentRankings] },
};
