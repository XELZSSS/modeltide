import { useMemo } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import ChartFrame from "@/client/components/charts/chart-frame";
import DoughnutChart, { type DoughnutSlice } from "@/client/components/charts/doughnut-chart";
import { CHART_EMPTY_CLASS, FLEX_CHART_HEIGHT, useChartTheme } from "@/client/components/charts/theme";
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

  const slices = useMemo<DoughnutSlice[]>(
    () =>
      tasks.map((slice, index) => {
        const label = sliceLabelOf(slice, t);
        return {
          value: slice.total,
          color: sliceColors[index]!,
          tooltipText: `${label}: ${formatShortNumber(slice.total, t("notAvailable"))} (${percentOf(slice.total, total, t)})`,
        };
      }),
    [tasks, sliceColors, t, total],
  );

  const caption = useMemo(() => slices.map((slice) => slice.tooltipText).join("; "), [slices]);

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("openSourceTrendingStats")} subtitle={t("huggingFaceSource")} />
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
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
                <DoughnutChart theme={theme} slices={slices} ariaLabel={t("opensourceTaskShare")} />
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
