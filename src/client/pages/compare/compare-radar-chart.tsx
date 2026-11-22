import { useMemo } from "react";
import { defaults, type Chart, type ChartData, type ChartOptions } from "chart.js";
import { registerRadar } from "@/client/charts/register";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { hexToRgba } from "@/shared/utils/color";
import {
  AXIS_STEP,
  RADAR_CHART_HEIGHT,
  axisTickStyle,
  chartBase,
  legendStyle,
  seriesColor,
  useChartTheme,
} from "@/client/charts/theme";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import ChartCanvas from "@/client/components/charts/chart-canvas";
import ChartFrame from "@/client/components/charts/chart-frame";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { modelDisplayName, modelId } from "@/shared/utils/models";
import { formatScore } from "@/shared/utils";
import { buildRadarData, radarMaxFor } from "@/client/utils/compare-logic";

registerRadar();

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

  const data = useMemo<ChartData<"radar">>(
    () => ({
      labels: radarData.map((row) => row.metric),
      datasets: display.map(({ key, name }, index) => {
        const color = seriesColor(theme, index);
        return {
          label: name,
          data: radarData.map((row) => (key ? (row.values[key] ?? null) : null)),
          borderColor: color,
          backgroundColor: hexToRgba(color, 0.06),
          borderWidth: 2,
          pointStyle: "circle",
          pointRadius: 2,
          pointBackgroundColor: color,
          pointBorderColor: color,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: color,
          pointHoverBorderColor: color,
        };
      }),
    }),
    [radarData, display, theme],
  );

  const options = useMemo<ChartOptions<"radar">>(() => {
    const style = legendStyle(theme);
    return {
      ...chartBase,
      interaction: { mode: "index", intersect: false },
      layout: { padding: isMobile ? 4 : 8 },
      scales: {
        r: {
          min: 0,
          max: radarMax,
          ticks: {
            ...axisTickStyle(theme),
            stepSize: AXIS_STEP,
            backdropColor: "transparent",
          },
          grid: { color: theme.grid },
          angleLines: { color: theme.grid },
          pointLabels: { color: theme.tickSecondary, font: { size: isMobile ? 10 : 11 }, padding: 4 },
        },
      },
      plugins: {
        legend: {
          ...style,
          labels: {
            ...style.labels,
            generateLabels: (chart: Chart) =>
              defaults.plugins.legend.labels.generateLabels(chart).map((item) => ({
                ...item,
                fillStyle: item.strokeStyle,
              })),
          },
        },
        tooltip: { enabled: false },
      },
    };
  }, [theme, isMobile, radarMax]);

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

  return (
    <Card>
      <CardContent className="flex h-full items-center justify-center p-3 sm:p-6">
        <ChartFrame height={RADAR_CHART_HEIGHT}>
          <ChartCanvas type="radar" data={data} options={options} role="img" aria-label={t("modelComparison")} />
          <figcaption className="sr-only">{caption}</figcaption>
        </ChartFrame>
      </CardContent>
    </Card>
  );
}
