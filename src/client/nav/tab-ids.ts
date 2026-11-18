export const RANKING_TABS = [
  "modelRankings",
  "openRouterRankings",
  "openSourceRankings",
  "hallucinationRankings",
  "decisionRankings",
  "cursorBenchRankings",
  "codingAgentRankings",
  "providerCompare",
] as const;

export type RankingTabId = (typeof RANKING_TABS)[number];
