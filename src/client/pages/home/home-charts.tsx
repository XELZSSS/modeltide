import { useMemo } from "react";
import type { ChartData, ChartOptions } from "chart.js";
import { registerBar } from "@/client/charts/register";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import ChartCanvas from "@/client/components/charts/chart-canvas";
import ChartFrame from "@/client/components/charts/chart-frame";
import {
  AXIS_MAX,
  AXIS_STEP,
  CHART_EMPTY_CLASS,
  RANKING_CHART_HEIGHT,
  axisTickStyle,
  cartesianChartOptions,
  ceilToStep,
  seriesColor,
  useChartTheme,
} from "@/client/charts/theme";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";
import { formatIndex } from "@/shared/utils";
import { isFiniteNumber } from "@/shared/utils/number";
import { shortModelId } from "@/shared/utils/models";
import { FALLBACK_DASH } from "@/shared/config/ui";
import { cn } from "@/client/utils/cn";
import { useDevice } from "@/client/device";
import type { HomeChartPoint } from "@/shared/types";

registerBar();

const BAR_RADIUS = 3;
const AXIS_LABEL_MAX_CHARS = 15;
const MOBILE_AXIS_LABEL_MAX_CHARS = 16;
const PHONE_ROWS = 7;
const tickLabel = (value: string | number): string => formatIndex(Number(value));

function axisLabel(value: string, maxChars: number): string {
  return value.length > maxChars ? `${value.slice(0, maxChars - 1)}…` : value;
}

interface HomeChartsProps {
  models: HomeChartPoint[];
}

export default function HomeCharts({ models }: HomeChartsProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const isMobile = useDevice();

  const rows = useMemo(
    () => models.filter((model) => isFiniteNumber(model.score)).slice(0, isMobile ? PHONE_ROWS : undefined),
    [models, isMobile],
  );

  const fullLabels = useMemo(() => rows.map((m) => shortModelId(m.name) || m.id || FALLBACK_DASH), [rows]);

  const labels = useMemo(
    () => fullLabels.map((label) => axisLabel(label, isMobile ? MOBILE_AXIS_LABEL_MAX_CHARS : AXIS_LABEL_MAX_CHARS)),
    [fullLabels, isMobile],
  );

  const valueMax = useMemo(() => ceilToStep(rows.reduce((peak, row) => Math.max(peak, row.score), AXIS_MAX)), [rows]);

  const data = useMemo<ChartData<"bar">>(
    () => ({
      labels,
      datasets: [
        {
          label: t("score"),
          data: rows.map((m) => m.score),
          backgroundColor: seriesColor(theme, 0),
          borderRadius: BAR_RADIUS,
          borderSkipped: false,
          categoryPercentage: 0.7,
          barPercentage: 0.9,
        },
      ],
    }),
    [labels, rows, t, theme],
  );

  const options = useMemo(
    () =>
      cartesianChartOptions<"bar", "category">(theme, {
        interaction: { mode: "index", intersect: false },
        x: {
          type: "category",
          ticks: {
            ...axisTickStyle(theme),
            font: { size: 10 },
            autoSkip: false,
            maxRotation: isMobile ? 45 : 0,
            minRotation: isMobile ? 45 : 0,
          },
          grid: { display: false },
        },
        y: {
          min: 0,
          max: valueMax,
          ticks: { ...axisTickStyle(theme), stepSize: AXIS_STEP, callback: tickLabel },
        },
        tooltip: {
          callbacks: {
            title: (items) => fullLabels[items[0]?.dataIndex ?? -1] ?? "",
            label: (ctx) => {
              const value = ctx.parsed.y;
              return `${ctx.dataset.label}: ${value == null ? FALLBACK_DASH : formatIndex(value)}`;
            },
          },
        },
      }) as ChartOptions<"bar">,
    [theme, isMobile, valueMax, fullLabels],
  );

  const caption = useMemo(() => rows.map((m) => `${m.name}: ${formatIndex(m.score)}`).join("; "), [rows]);

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("intelligenceIndex")} subtitle={t("artificialSource")} />
        {rows.length === 0 ? (
          <EmptyState
            variant="plain"
            message={t("noRankingsData")}
            className={cn(CHART_EMPTY_CLASS, RANKING_CHART_HEIGHT)}
          />
        ) : (
          <ChartFrame height={RANKING_CHART_HEIGHT}>
            <ChartCanvas type="bar" data={data} options={options} aria-label={t("intelligenceIndex")} role="img" />
            <figcaption className="sr-only">{caption}</figcaption>
          </ChartFrame>
        )}
      </CardContent>
    </Card>
  );
}
