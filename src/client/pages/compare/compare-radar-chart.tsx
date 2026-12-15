import { useMemo } from "react";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { AXIS_STEP, RADAR_CHART_HEIGHT, seriesColor, useChartTheme } from "@/client/components/charts/theme";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import ChartFrame from "@/client/components/charts/chart-frame";
import RadarChart, { type RadarDataset } from "@/client/components/charts/radar-chart";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { modelDisplayName, modelId } from "@/shared/utils/models";
import { formatScore } from "@/shared/utils";
import { buildRadarData, radarMaxFor } from "@/client/utils/compare-logic";

interface CompareRadarChartProps {
  models: ArtificialAnalysisModel[];
}

export default function CompareRadarChart({ models }: CompareRadarChartProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const isMobile = useDevice();

  const radarData = useMemo(() => buildRadarData(t, models), [t, models]);
  const radarMax = useMemo(() => radarMaxFor(radarData), [radarData]);
  const display = useMemo(
    () => models.map((model) => ({ key: modelId(model), name: modelDisplayName(model) })),
    [models],
  );

  const labels = useMemo(() => radarData.map((row) => row.metric), [radarData]);

  const datasets = useMemo<RadarDataset[]>(
    () =>
      display.map(({ key, name }, index) => ({
        label: name,
        color: seriesColor(theme, index),
        values: radarData.map((row) => (key ? (row.values[key] ?? null) : null)),
      })),
    [radarData, display, theme],
  );

  const caption = useMemo(
    () =>
      radarData
        .map((row) => {
          const values = display.map(({ key, name }) => {
            const v = key ? row.values[key] : null;
            return `${name}: ${typeof v === "number" ? formatScore(v, t) : t("notAvailable")}`;
          });
          return `${row.metric} — ${values.join(", ")}`;
        })
        .join("; "),
    [radarData, display, t],
  );

  if (labels.length < 3) return null;

  return (
    <Card>
      <CardContent className="flex h-full items-center justify-center p-3 sm:p-6">
        <ChartFrame height={RADAR_CHART_HEIGHT}>
          <RadarChart
            theme={theme}
            labels={labels}
            datasets={datasets}
            max={radarMax}
            step={AXIS_STEP}
            compact={isMobile}
            ariaLabel={t("modelComparison")}
          />
          <figcaption className="sr-only">{caption}</figcaption>
        </ChartFrame>
      </CardContent>
    </Card>
  );
}
