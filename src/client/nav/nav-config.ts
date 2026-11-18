import type { TranslationKey } from "@/shared/i18n";
import { SITE_URLS } from "@/shared/config/sites";
import { RANKING_TABS, type RankingTabId } from "./tab-ids";
import { SOURCES } from "./sources";

export { RANKING_TABS, type RankingTabId };

// Both names describe the URL shape `src/client/router/paths.ts` owns, and are re-exported here because the tab hooks
// that read them live next to the tab configuration rather than next to the router.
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

/** The line under the description. Every tab carries the site-wide "for reference only" line; a tab whose source can say
 * what it actually measures overrides it here. */
export const RANKING_TAB_NOTE: Partial<Record<RankingTabId, TranslationKey>> = {
  cursorBenchRankings: "cursorBenchAbout",
};

export const REPO_URL = SITE_URLS.repository;

export function isRankingTabId(tabs: readonly string[], value: string): value is RankingTabId {
  return tabs.includes(value);
}
