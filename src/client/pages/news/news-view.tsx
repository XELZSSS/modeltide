import { useMemo } from "react";
import { useTranslation } from "@/client/i18n";
import TabbedPage from "@/client/components/navigation/tabbed-page";
import SuspenseQuery from "@/client/router/suspense-query";
import { useClientTab } from "@/client/hooks/use-client-tab";
import { usePrefetchIntent } from "@/client/hooks/use-prefetch";
import { qNewsByCategory } from "@/client/api/query/catalog";
import type { TabItem } from "@/client/components/navigation/tabs";
import type { TranslationKey } from "@/shared/i18n";
import type { NewsCategory } from "@/shared/types";
import { NEWS_CATEGORIES } from "@/shared/types/news";
import { TAB_PARAM } from "@/client/nav/nav-config";
import NewsCategoryData from "./news-category-data";

const CATEGORY_LABELS: Record<NewsCategory, TranslationKey> = {
  industry: "catIndustry",
  opensource: "catOpenSource",
  hardware: "catHardware",
  research: "catResearch",
};

function isNewsCategory(value: string): value is NewsCategory {
  return (NEWS_CATEGORIES as readonly string[]).includes(value);
}

export default function NewsView() {
  const { t } = useTranslation();
  const [activeCategory, setActiveCategory] = useClientTab(TAB_PARAM, NEWS_CATEGORIES, NEWS_CATEGORIES[0]!);

  const tabs = useMemo<TabItem[]>(() => NEWS_CATEGORIES.map((id) => ({ id, label: t(CATEGORY_LABELS[id]) })), [t]);

  const tabIntent = usePrefetchIntent<NewsCategory>((id) => ({ queries: [qNewsByCategory(id)] }));

  const onTabIntent = (tabId: string, active: boolean): void => {
    if (!active) {
      tabIntent.cancel();
      return;
    }
    if (isNewsCategory(tabId)) tabIntent.hover(tabId);
  };

  return (
    <TabbedPage
      title={t("aiNews")}
      tabs={tabs}
      activeTab={activeCategory}
      onTabChange={setActiveCategory}
      onTabIntent={onTabIntent}
    >
      <SuspenseQuery>
        <NewsCategoryData key={activeCategory} categoryId={activeCategory} />
      </SuspenseQuery>
    </TabbedPage>
  );
}
