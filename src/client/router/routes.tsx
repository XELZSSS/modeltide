import { createElement } from "react";
import type { RouteObject } from "react-router";
import {
  qArtificialList,
  qClosedReleasesList,
  qHomeDashboard,
  qNewsByCategory,
  qOpenRouterList,
} from "@/client/api/query/catalog";
import { NEWS_CATEGORIES } from "@/shared/types/news";
import { DEFAULT_RANKING_TAB } from "@/client/nav/nav-config";
import { RANKING_TAB_DEFS } from "@/client/pages/rankings/tab-loaders";
import App from "@/client/app";
import { loadableView, preloadChunk } from "./lazy-view";
import { NAV_ENTRIES } from "./nav-items";
import type { Prefetchable, RouteHandle } from "./route-meta";
import { PATHS } from "./paths";

const loadHomeView = () => import("@/client/pages/home/home-view");
const loadRankingsHubView = () => {
  preloadChunk(RANKING_TAB_DEFS[DEFAULT_RANKING_TAB].load);
  return import("@/client/pages/rankings/rankings-hub-view");
};
const loadModelView = () => import("@/client/pages/model/model-view");
const loadCompareView = () => import("@/client/pages/compare/compare-view");
const loadPriceCompareView = () => import("@/client/pages/compare/price-compare-view");
const loadReleasesView = () => import("@/client/pages/releases/releases-view");
const loadNewsView = () => import("@/client/pages/news/news-view");
const loadNotFound = () => import("@/client/components/feedback/not-found");

const HomeView = loadableView(loadHomeView);
const RankingsHubView = loadableView(loadRankingsHubView);
const ModelDetailView = loadableView(loadModelView);
const CompareView = loadableView(loadCompareView);
const PriceCompareView = loadableView(loadPriceCompareView);
const ReleasesView = loadableView(loadReleasesView);
const NewsView = loadableView(loadNewsView);
const NotFoundView = loadableView(loadNotFound);

const newsPrefetch: readonly Prefetchable[] = [qNewsByCategory(NEWS_CATEGORIES[0]!)];

function navOf(path: string): RouteHandle["nav"] {
  const entry = NAV_ENTRIES.find((candidate) => candidate.path === path);
  return entry === undefined
    ? undefined
    : {
        group: entry.group,
        labelKey: entry.labelKey,
        icon: entry.icon,
        activePrefixes: entry.activePrefixes,
      };
}

export const ROUTES: RouteObject[] = [
  {
    path: PATHS.home,
    element: createElement(App),
    children: [
      {
        index: true,
        element: createElement(HomeView),
        handle: { titleKey: "home", load: loadHomeView, prefetch: [qHomeDashboard], nav: navOf(PATHS.home) },
      },
      {
        path: PATHS.rankings,
        element: createElement(RankingsHubView),
        handle: {
          titleKey: "rankings",
          load: loadRankingsHubView,
          prefetch: RANKING_TAB_DEFS[DEFAULT_RANKING_TAB].queries,
          nav: navOf(PATHS.rankings),
        },
      },
      {
        path: PATHS.compare,
        element: createElement(CompareView),
        handle: { titleKey: "modelComparison", load: loadCompareView, prefetch: [qArtificialList] },
      },
      {
        path: PATHS.priceCompare,
        element: createElement(PriceCompareView),
        handle: { titleKey: "priceComparison", load: loadPriceCompareView, prefetch: [qArtificialList] },
      },
      {
        path: PATHS.releases,
        element: createElement(ReleasesView),
        handle: {
          titleKey: "releases",
          load: loadReleasesView,
          prefetch: [qClosedReleasesList],
          nav: navOf(PATHS.releases),
        },
      },
      {
        path: PATHS.news,
        element: createElement(NewsView),
        handle: { titleKey: "aiNews", load: loadNewsView, prefetch: newsPrefetch, nav: navOf(PATHS.news) },
      },
      {
        path: PATHS.modelDetail,
        element: createElement(ModelDetailView),
        handle: { titleKey: "modelDetail", load: loadModelView, prefetch: [qArtificialList, qOpenRouterList] },
      },
      { path: "*", element: createElement(NotFoundView), handle: { titleKey: "notFound" } },
    ],
  },
];
