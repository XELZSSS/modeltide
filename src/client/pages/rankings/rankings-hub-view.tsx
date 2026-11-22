import { lazy, useEffect, useMemo, type ComponentType } from "react";
import TabbedPage from "@/client/components/navigation/tabbed-page";
import type { TabItem } from "@/client/components/navigation/tabs";
import SearchInput from "@/client/search/search-input";
import SuspenseQuery from "@/client/router/suspense-query";
import { preloadChunk } from "@/client/router/lazy-view";
import { usePrefetchIntent } from "@/client/hooks/use-prefetch";
import { useClientTab } from "@/client/hooks/use-client-tab";
import { whenIdle } from "@/client/bootstrap";
import { useTranslation } from "@/client/i18n";
import {
  DEFAULT_RANKING_TAB,
  isRankingTabId,
  RANKING_TABS,
  RANKING_TAB_NOTE,
  RANKING_TAB_SOURCE_LABEL,
  TAB_PARAM,
  type RankingTabId,
} from "@/client/nav/nav-config";
import { RANKING_TAB_DEFS } from "./tab-loaders";

const TAB_COMPONENTS = Object.fromEntries(
  RANKING_TABS.map((id): [RankingTabId, ComponentType] => [id, lazy(RANKING_TAB_DEFS[id].load)]),
) as Record<RankingTabId, ComponentType>;

export default function RankingsHubView() {
  const { t } = useTranslation();
  const [activeTabId, handleTabChange] = useClientTab(TAB_PARAM, RANKING_TABS, DEFAULT_RANKING_TAB);

  const tabs = useMemo<TabItem[]>(() => RANKING_TABS.map((id) => ({ id, label: t(id) })), [t]);

  const tabIntent = usePrefetchIntent<RankingTabId>((id) => ({
    queries: RANKING_TAB_DEFS[id].queries,
    load: RANKING_TAB_DEFS[id].load,
  }));

  useEffect(() => {
    whenIdle(() => preloadChunk(RANKING_TAB_DEFS.openRouterRankings.load));
  }, []);

  const onTabIntent = (tabId: string, active: boolean): void => {
    if (!active) {
      tabIntent.cancel();
      return;
    }
    if (isRankingTabId(RANKING_TABS, tabId)) tabIntent.hover(tabId);
  };

  const ActiveContent = TAB_COMPONENTS[activeTabId];

  return (
    <TabbedPage
      compact
      title={t(activeTabId)}
      description={t(RANKING_TAB_SOURCE_LABEL[activeTabId])}
      tabs={tabs}
      activeTab={activeTabId}
      tabSize="md"
      tabFill
      actions={<SearchInput />}
      onTabIntent={onTabIntent}
      onTabChange={handleTabChange}
    >
      <p className="ui-meta">{t(RANKING_TAB_NOTE[activeTabId] ?? "dataDisclaimer")}</p>
      <SuspenseQuery>
        <ActiveContent />
      </SuspenseQuery>
    </TabbedPage>
  );
}
