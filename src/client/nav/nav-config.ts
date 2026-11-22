import type { TranslationKey } from "@/shared/i18n";
import { SITE_URLS } from "@/shared/config/sites";
import { RANKING_TABS, type RankingTabId } from "./tab-ids";
import { SOURCES } from "./sources";

export { RANKING_TABS, type RankingTabId };

export { TAB_PARAM, VIEW_PARAM } from "@/client/router/paths";

export const DEFAULT_RANKING_TAB: RankingTabId = RANKING_TABS[0];

export const RANKING_TAB_SOURCE_LABEL: Record<RankingTabId, TranslationKey> = {
  modelRankings: SOURCES.aa.labelKey,
  openRouterRankings: SOURCES.or.labelKey,
  openSourceRankings: SOURCES.os.labelKey,
  hallucinationRankings: SOURCES.hall.labelKey,
  decisionRankings: SOURCES.aa.labelKey,
  cursorBenchRankings: "cursorBenchSource",
  codingAgentRankings: SOURCES.aa.labelKey,
  providerCompare: SOURCES.aa.labelKey,
};

export const RANKING_TAB_NOTE: Partial<Record<RankingTabId, TranslationKey>> = {
  cursorBenchRankings: "cursorBenchAbout",
};

export const REPO_URL = SITE_URLS.repository;

export function isRankingTabId(tabs: readonly string[], value: string): value is RankingTabId {
  return tabs.includes(value);
}
