import type { ChartTheme } from "@/client/charts/theme";
import { hexToRgba } from "@/shared/utils/color";
import { polarPoint, polygonPoints, tickValues, type ChartPoint } from "./chart-geometry";
import { useChartSize } from "./use-chart-size";

export interface RadarDataset {
  label: string;
  color: string;
  values: readonly (number | null)[];
}

interface RadarChartProps {
  theme: ChartTheme;
  labels: readonly string[];
  datasets: readonly RadarDataset[];
  max: number;
  step: number;
  compact: boolean;
  ariaLabel?: string;
}

const LEGEND_DOT_SIZE = 12;

/**
 * Radar chart replacing the Chart.js radar (which rendered with its tooltip
 * disabled): stepped rings, angle lines, point labels outside the plot,
 * a dot legend on top, and one filled polygon per dataset with null values
 * skipped. Exact values stay available in the sr-only caption and the
 * comparison table below the chart.
 */
export default function RadarChart({ theme, labels, datasets, max, step, compact, ariaLabel }: RadarChartProps) {
  const { ref, size } = useChartSize<HTMLDivElement>();

  const labelSpace = compact ? 26 : 32;
  const radius = Math.max(0, Math.min(size.width, size.height) / 2 - labelSpace);
  const cx = size.width / 2;
  const cy = size.height / 2;
  const angleStep = labels.length > 0 ? (Math.PI * 2) / labels.length : 0;
  const angleAt = (index: number): number => index * angleStep;
  const ticks = tickValues(max, step).filter((tick) => tick > 0);

  const labelAnchor = (angle: number): "start" | "middle" | "end" => {
    const horizontal = Math.sin(angle);
    if (horizontal > 0.35) return "start";
    if (horizontal < -0.35) return "end";
    return "middle";
  };

  const datasetPath = (values: readonly (number | null)[]): string => {
    const points: ChartPoint[] = [];
    values.forEach((value, index) => {
      if (value === null || labels[index] === undefined) return;
      const clamped = Math.min(Math.max(value, 0), max);
      points.push(polarPoint(cx, cy, max > 0 ? (clamped / max) * radius : 0, angleAt(index)));
    });
    if (points.length < 2) return "";
    return points.map((point, i) => `${i === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ") + " Z";
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pb-2">
        {datasets.map((dataset) => (
          <span key={dataset.label} className="flex items-center" style={{ color: theme.tickSecondary, fontSize: 12 }}>
            <span
              className="shrink-0 rounded-full"
              style={{
                width: LEGEND_DOT_SIZE,
                height: LEGEND_DOT_SIZE,
                marginRight: 6,
                backgroundColor: dataset.color,
              }}
            />
            {dataset.label}
          </span>
        ))}
      </div>
      <div ref={ref} className="relative min-h-0 flex-1">
        {size.width > 0 && labels.length > 0 && (
          <svg width={size.width} height={size.height} role="img" aria-label={ariaLabel}>
            {ticks.map((tick) => (
              <polygon
                key={tick}
                points={polygonPoints(
                  labels.map((_, index) => polarPoint(cx, cy, max > 0 ? (tick / max) * radius : 0, angleAt(index))),
                )}
                fill="none"
                stroke={theme.grid}
                strokeWidth={1}
              />
            ))}
            {labels.map((_, index) => {
              const end = polarPoint(cx, cy, radius, angleAt(index));
              return <line key={index} x1={cx} y1={cy} x2={end.x} y2={end.y} stroke={theme.grid} strokeWidth={1} />;
            })}
            {ticks.map((tick) => (
              <text
                key={tick}
                x={cx + 6}
                y={cy - (max > 0 ? (tick / max) * radius : 0)}
                dominantBaseline="central"
                fontSize={12}
                fill={theme.tickSecondary}
              >
                {tick}
              </text>
            ))}
            {datasets.map((dataset) => {
              const path = datasetPath(dataset.values);
              return path === "" ? null : (
                <path
                  key={dataset.label}
                  d={path}
                  fill={hexToRgba(dataset.color, 0.06)}
                  stroke={dataset.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              );
            })}
            {datasets.map((dataset) =>
              dataset.values.map((value, index) => {
                if (value === null || labels[index] === undefined) return null;
                const clamped = Math.min(Math.max(value, 0), max);
                const point = polarPoint(cx, cy, max > 0 ? (clamped / max) * radius : 0, angleAt(index));
                return (
                  <circle
                    key={`${dataset.label}-${index}`}
                    cx={point.x}
                    cy={point.y}
                    r={2}
                    fill={dataset.color}
                    stroke={dataset.color}
                  />
                );
              }),
            )}
            {labels.map((label, index) => {
              const angle = angleAt(index);
              const point = polarPoint(cx, cy, radius + (compact ? 10 : 12), angle);
              return (
                <text
                  key={index}
                  x={point.x}
                  y={point.y}
                  textAnchor={labelAnchor(angle)}
                  dominantBaseline="central"
                  fontSize={compact ? 10 : 11}
                  fill={theme.tickSecondary}
                >
                  {label}
                </text>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
}
