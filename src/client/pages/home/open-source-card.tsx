import { useMemo } from "react";
import type { ChartData, ChartOptions } from "chart.js";
import { registerDoughnut } from "@/client/charts/register";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import ChartCanvas from "@/client/components/charts/chart-canvas";
import ChartFrame from "@/client/components/charts/chart-frame";
import {
  CHART_EMPTY_CLASS,
  FLEX_CHART_HEIGHT,
  chartBase,
  defaultTooltipOptions,
  useChartTheme,
} from "@/client/charts/theme";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";
import { formatPercent, formatShortNumber } from "@/shared/utils";
import { cn } from "@/client/utils/cn";
import type { HomeBarStat } from "./use-home-stats";
import RankedListRows from "./ranked-list-rows";
import { OTHER_TASK_KEY, UNTAGGED_TASK_KEY, taskLabel, type TaskSlice } from "@/shared/i18n/task-labels";
import { useDevice } from "@/client/device";
import Dot from "@/client/components/ui/dot";
import type { TFunction } from "@/shared/i18n";

registerDoughnut();

interface OpenSourceCardProps {
  tasks: TaskSlice[];
  trending: HomeBarStat[];
}

function sliceLabelOf(slice: TaskSlice, t: TFunction): string {
  if (slice.key === UNTAGGED_TASK_KEY) return t("untaggedTasks");
  if (slice.key === OTHER_TASK_KEY) return t("otherTasks");
  return taskLabel(slice.key, t);
}

function percentOf(part: number, total: number, t: TFunction): string {
  return formatPercent(total > 0 ? (part / total) * 100 : 0, t);
}

export default function OpenSourceCard({ tasks, trending }: OpenSourceCardProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const isMobile = useDevice();

  const total = useMemo(() => tasks.reduce((sum, slice) => sum + slice.total, 0), [tasks]);

  const sliceColors = useMemo<string[]>(() => {
    const available = [...theme.donut];
    for (const color of theme.palette) if (!available.includes(color)) available.push(color);
    return tasks.map((_, i) => available[i % available.length]!);
  }, [theme, tasks]);

  const data = useMemo<ChartData<"doughnut">>(
    () => ({
      labels: tasks.map((s) => sliceLabelOf(s, t)),
      datasets: [
        {
          data: tasks.map((s) => s.total),
          backgroundColor: sliceColors,
          borderColor: theme.tooltipBg,
          borderWidth: 2,
          borderRadius: 3,
          spacing: 1,
          hoverOffset: 0,
        },
      ],
    }),
    [tasks, sliceColors, t, theme],
  );

  const options = useMemo<ChartOptions<"doughnut">>(
    () => ({
      ...chartBase,
      cutout: "62%",
      plugins: {
        legend: { display: false },
        tooltip: {
          ...defaultTooltipOptions(theme),
          callbacks: {
            label: (ctx) => {
              const v = ctx.parsed;
              return `${ctx.label}: ${formatShortNumber(v, t("notAvailable"))} (${percentOf(v, total, t)})`;
            },
          },
        },
      },
    }),
    [theme, t, total],
  );

  const caption = useMemo(
    () =>
      tasks
        .map(
          (s) =>
            `${sliceLabelOf(s, t)}: ${formatShortNumber(s.total, t("notAvailable"))} (${percentOf(s.total, total, t)})`,
        )
        .join("; "),
    [tasks, t, total],
  );

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("openSourceTrendingStats")} subtitle={t("huggingFaceSource")} />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5">
          <div className="flex min-w-0 flex-col">
            <p className="mb-2 ui-caption font-medium">{t("opensourceTaskShare")}</p>
            {tasks.length === 0 ? (
              <EmptyState
                variant="plain"
                message={t("notAvailable")}
                className={cn(CHART_EMPTY_CLASS, FLEX_CHART_HEIGHT)}
              />
            ) : (
              <ChartFrame height={FLEX_CHART_HEIGHT}>
                <ChartCanvas
                  type="doughnut"
                  data={data}
                  options={options}
                  aria-label={t("opensourceTaskShare")}
                  role="img"
                />
                <figcaption className="sr-only">{caption}</figcaption>
              </ChartFrame>
            )}
            {isMobile && tasks.length > 0 && (
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                {tasks.map((slice, i) => (
                  <li key={slice.key} className="flex min-w-0 items-center gap-1.5">
                    <Dot size="sm" color={sliceColors[i]} />
                    <span className="truncate ui-caption" title={sliceLabelOf(slice, t)}>
                      {sliceLabelOf(slice, t)}
                    </span>
                    <span className="ml-auto shrink-0 ui-meta tabular-nums">{percentOf(slice.total, total, t)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="flex min-w-0 flex-col">
            <p className="mb-2 ui-caption font-medium">{t("downloads")}</p>
            {trending.length === 0 ? (
              <EmptyState variant="plain" compact className="min-h-50" message={t("notAvailable")} />
            ) : (
              <RankedListRows rows={trending} />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
