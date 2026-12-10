import { useState } from "react";
import type { ChartTheme } from "@/client/charts/theme";
import ChartTooltip from "./chart-tooltip";
import { tickValues } from "./chart-geometry";
import { useChartSize } from "./use-chart-size";

interface BarChartProps {
  theme: ChartTheme;
  labels: readonly string[];
  values: readonly number[];
  max: number;
  step: number;
  color: string;
  legendLabel: string;
  rotateLabels: boolean;
  formatTick: (value: number) => string;
  tooltipTitle: (index: number) => string;
  tooltipText: (index: number) => string;
  ariaLabel?: string;
}

const PAD_LEFT = 36;
const PAD_RIGHT = 8;
const PAD_TOP = 8;
const PAD_BOTTOM_LABELS = 22;
const PAD_BOTTOM_ROTATED = 48;
const BAR_WIDTH_RATIO = 0.63;
const BAR_RADIUS = 3;
const LEGEND_DOT_SIZE = 12;

/**
 * Single-series bar chart replacing the Chart.js bar: category bands with
 * 63% bars (categoryPercentage 0.7 x barPercentage 0.9), a linear Y axis
 * stepped by `step`, and an index-mode hover tooltip (nearest band).
 */
export default function BarChart({
  theme,
  labels,
  values,
  max,
  step,
  color,
  legendLabel,
  rotateLabels,
  formatTick,
  tooltipTitle,
  tooltipText,
  ariaLabel,
}: BarChartProps) {
  const { ref, size } = useChartSize<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const padBottom = rotateLabels ? PAD_BOTTOM_ROTATED : PAD_BOTTOM_LABELS;
  const plotWidth = Math.max(0, size.width - PAD_LEFT - PAD_RIGHT);
  const plotHeight = Math.max(0, size.height - PAD_TOP - padBottom);
  const plotRight = PAD_LEFT + plotWidth;
  const plotBottom = PAD_TOP + plotHeight;
  const count = values.length;
  const bandWidth = count > 0 ? plotWidth / count : 0;
  const barWidth = bandWidth * BAR_WIDTH_RATIO;
  const ticks = tickValues(max, step);

  const barLeft = (index: number): number => PAD_LEFT + index * bandWidth + (bandWidth - barWidth) / 2;
  const barCenter = (index: number): number => PAD_LEFT + index * bandWidth + bandWidth / 2;
  const barTop = (value: number): number => PAD_TOP + plotHeight - (max > 0 ? (value / max) * plotHeight : 0);

  const activateAt = (clientX: number): void => {
    const element = ref.current;
    if (!element || count === 0 || bandWidth <= 0) return;
    const rect = element.getBoundingClientRect();
    const index = Math.floor((clientX - rect.left - PAD_LEFT) / bandWidth);
    setActive(Math.min(count - 1, Math.max(0, index)));
  };

  const showTooltip = active !== null && active < count && size.width > 0;

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-center pb-2.5" style={{ color: theme.tickSecondary, fontSize: 12 }}>
        <span
          className="shrink-0 rounded-full"
          style={{ width: LEGEND_DOT_SIZE, height: LEGEND_DOT_SIZE, marginRight: 6, backgroundColor: color }}
        />
        {legendLabel}
      </div>
      <div
        ref={ref}
        className="relative min-h-0 flex-1"
        onPointerMove={(event) => activateAt(event.clientX)}
        onPointerDown={(event) => activateAt(event.clientX)}
        onPointerLeave={() => setActive(null)}
      >
        {size.width > 0 && (
          <svg width={size.width} height={size.height} role="img" aria-label={ariaLabel}>
            {ticks.map((tick) => {
              const y = PAD_TOP + plotHeight - (max > 0 ? (tick / max) * plotHeight : 0);
              return (
                <g key={tick}>
                  <line x1={PAD_LEFT} x2={plotRight} y1={y} y2={y} stroke={theme.grid} strokeWidth={1} />
                  <text
                    x={PAD_LEFT - 6}
                    y={y}
                    textAnchor="end"
                    dominantBaseline="central"
                    fontSize={12}
                    fill={theme.tickSecondary}
                  >
                    {formatTick(tick)}
                  </text>
                </g>
              );
            })}
            <line x1={PAD_LEFT} x2={plotRight} y1={plotBottom} y2={plotBottom} stroke={theme.grid} strokeWidth={1} />
            <line x1={PAD_LEFT} x2={PAD_LEFT} y1={PAD_TOP} y2={plotBottom} stroke={theme.grid} strokeWidth={1} />
            {values.map((value, index) => (
              <rect
                key={index}
                x={barLeft(index)}
                y={barTop(value)}
                width={barWidth}
                height={Math.max(0, plotBottom - barTop(value))}
                rx={BAR_RADIUS}
                fill={color}
              />
            ))}
            {labels.map((label, index) =>
              rotateLabels ? (
                <text
                  key={index}
                  x={barCenter(index)}
                  y={plotBottom + 14}
                  textAnchor="end"
                  fontSize={10}
                  fill={theme.tickSecondary}
                  transform={`rotate(-45 ${barCenter(index)} ${plotBottom + 14})`}
                >
                  {label}
                </text>
              ) : (
                <text
                  key={index}
                  x={barCenter(index)}
                  y={plotBottom + 8}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                  fontSize={10}
                  fill={theme.tickSecondary}
                >
                  {label}
                </text>
              ),
            )}
          </svg>
        )}
        {showTooltip && (
          <ChartTooltip
            theme={theme}
            title={tooltipTitle(active)}
            lines={[{ color, text: tooltipText(active) }]}
            x={barCenter(active)}
            y={barTop(values[active]!)}
            containerWidth={size.width}
          />
        )}
      </div>
    </div>
  );
}
