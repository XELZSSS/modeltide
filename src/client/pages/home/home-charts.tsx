import { useMemo } from "react";
import ChartFrame from "@/client/components/charts/chart-frame";
import BarChart from "@/client/components/charts/bar-chart";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import {
  AXIS_MAX,
  AXIS_STEP,
  CHART_EMPTY_CLASS,
  RANKING_CHART_HEIGHT,
  ceilToStep,
  seriesColor,
  useChartTheme,
} from "@/client/components/charts/theme";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";
import { formatIndex } from "@/shared/utils";
import { isFiniteNumber } from "@/shared/utils/number";
import { baseModelName, shortModelId } from "@/shared/utils/models";
import { FALLBACK_DASH } from "@/shared/config/ui";
import { cn } from "@/client/utils/cn";
import { useDevice } from "@/client/device";
import type { HomeChartPoint } from "@/shared/types";

const AXIS_LABEL_MAX_CHARS = 15;
const MOBILE_AXIS_LABEL_MAX_CHARS = 16;
const PHONE_ROWS = 7;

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
    () =>
      fullLabels.map((label) =>
        axisLabel(
          baseModelName(label),
          isMobile ? MOBILE_AXIS_LABEL_MAX_CHARS : rows.length > 8 ? 10 : AXIS_LABEL_MAX_CHARS,
        ),
      ),
    [fullLabels, isMobile, rows.length],
  );

  const valueMax = useMemo(() => ceilToStep(rows.reduce((peak, row) => Math.max(peak, row.score), AXIS_MAX)), [rows]);

  const values = useMemo(() => rows.map((m) => m.score), [rows]);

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
            <BarChart
              theme={theme}
              labels={labels}
              values={values}
              max={valueMax}
              step={AXIS_STEP}
              color={seriesColor(theme, 0)}
              legendLabel={t("score")}
              rotateLabels={isMobile}
              formatTick={(value) => formatIndex(value)}
              tooltipTitle={(index) => fullLabels[index] ?? ""}
              tooltipText={(index) => {
                const row = rows[index];
                return `${t("score")}: ${row ? formatIndex(row.score) : FALLBACK_DASH}`;
              }}
              ariaLabel={t("intelligenceIndex")}
            />
            <figcaption className="sr-only">{caption}</figcaption>
          </ChartFrame>
        )}
      </CardContent>
    </Card>
  );
}
