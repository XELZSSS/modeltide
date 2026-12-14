import { useSuspenseHomeDashboard } from "@/client/api/view-models";
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import PartialNotice from "@/client/components/feedback/partial-notice";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import RankedListRows from "./ranked-list-rows";
import SafeLink from "@/client/components/ui/safe-link";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { loadableView } from "@/client/router/lazy-view";
import { useTranslation } from "@/client/i18n";
import { rankingTabHref } from "@/client/nav/sources";
import { cn } from "@/client/utils/cn";
import { useHomeStats } from "./use-home-stats";
import ProviderSpeedCard from "./provider-speed-card";
import HallucinationCard from "./hallucination-card";
import CodingAgentsSection from "./coding-agents-section";
import type { HomeBarStat } from "./use-home-stats";
import type { HomeChartPoint } from "@/shared/types";
import type { TaskSlice } from "@/shared/i18n/task-labels";

const IndexRankingChart = loadableView<{ models: HomeChartPoint[] }>(() => import("./home-charts"));
const OpenSourceCard = loadableView<{ tasks: TaskSlice[]; trending: HomeBarStat[] }>(
  () => import("./open-source-card"),
);

const TAB_HREFS = {
  intelligence: rankingTabHref("modelRankings"),
  openSource: rankingTabHref("openSourceRankings"),
  providers: rankingTabHref("providerCompare"),
  accuracy: rankingTabHref("hallucinationRankings"),
  codingAgents: rankingTabHref("codingAgentRankings"),
  cursorBench: rankingTabHref("cursorBenchRankings"),
  usage: rankingTabHref("openRouterRankings"),
  decision: rankingTabHref("decisionRankings"),
} as const;

const CARD_LINK = cn("block h-full rounded-xl ui-motion", FOCUS_RING);

export default function HomeContent() {
  const { t, lang } = useTranslation();
  const { data: dashboardData, updatedAt } = useSuspenseHomeDashboard();

  useMalformedGuard(dashboardData.malformed, "homeDashboard");

  const {
    trendingStats,
    hallucinationStats,
    providerStats,
    codingAgents,
    codingRows,
    usageRows,
    decisionRows,
    statusLine,
    kpis,
  } = useHomeStats(dashboardData, t, { updatedAt, lang });

  return (
    <>
      {dashboardData.partial && <PartialNotice />}

      <header>
        <h1 className="ui-page-title">{t("homeTitle")}</h1>
        <p className="mt-1.5 ui-caption">{statusLine}</p>
      </header>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 border-b border-border pb-5 md:grid-cols-4 xl:grid-cols-8">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="flex min-w-0 flex-col items-center text-center">
            <dt className="ui-meta">{kpi.label}</dt>
            <dd className="mt-1 ui-metric whitespace-nowrap">{kpi.value}</dd>
            <dd className="mt-0.5 max-w-full min-w-0 truncate ui-caption" title={kpi.detail}>
              {kpi.detail}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 lg:grid-cols-12">
        <div className="md:col-span-2 lg:col-span-12">
          <SafeLink href={TAB_HREFS.intelligence} className={CARD_LINK}>
            <IndexRankingChart models={dashboardData.intelligence} />
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.openSource} className={CARD_LINK}>
            <OpenSourceCard tasks={dashboardData.openSourceTasks} trending={trendingStats} />
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.providers} className={CARD_LINK}>
            <ProviderSpeedCard providerStats={providerStats} />
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.accuracy} className={CARD_LINK}>
            <HallucinationCard rows={hallucinationStats} />
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.codingAgents} className={CARD_LINK}>
            <CodingAgentsSection agents={codingAgents} />
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.usage} className={CARD_LINK}>
            <Card className="h-full">
              <CardContent className="flex h-full flex-col">
                <CardHeader title={t("usageRankings")} subtitle={t("openRouterSource")} />
                <RankedListRows rows={usageRows} />
              </CardContent>
            </Card>
          </SafeLink>
        </div>
        <div className="lg:col-span-6">
          <SafeLink href={TAB_HREFS.decision} className={CARD_LINK}>
            <Card className="h-full">
              <CardContent className="flex h-full flex-col">
                <CardHeader title={t("decisionIndex")} subtitle={t("decisionSource")} />
                <RankedListRows rows={decisionRows} />
              </CardContent>
            </Card>
          </SafeLink>
        </div>
        <div className="md:col-span-2 lg:col-span-12">
          <SafeLink href={TAB_HREFS.cursorBench} className={CARD_LINK}>
            <Card className="h-full">
              <CardContent className="flex h-full flex-col">
                <CardHeader title={t("codeIndex")} subtitle={t("cursorBenchSource")} />
                <RankedListRows rows={codingRows} />
              </CardContent>
            </Card>
          </SafeLink>
        </div>
      </div>
    </>
  );
}
