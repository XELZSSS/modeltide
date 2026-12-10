import { useState } from "react";
import type { ChartTheme } from "@/client/charts/theme";
import ChartTooltip from "./chart-tooltip";
import { donutSlicePath, polarPoint } from "./chart-geometry";
import { useChartSize } from "./use-chart-size";

export interface DoughnutSlice {
  value: number;
  color: string;
  tooltipText: string;
}

interface DoughnutChartProps {
  theme: ChartTheme;
  slices: readonly DoughnutSlice[];
  ariaLabel?: string;
}

const CUTOUT_RATIO = 0.62;
const SLICE_SPACING_PX = 1;
const SLICE_BORDER_WIDTH = 2;

/**
 * Doughnut chart replacing the Chart.js doughnut: 62% cutout, 1px spacing,
 * 2px theme-coloured borders, no legend, hover tooltip on the hovered slice.
 */
export default function DoughnutChart({ theme, slices, ariaLabel }: DoughnutChartProps) {
  const { ref, size } = useChartSize<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);

  const total = slices.reduce((sum, slice) => sum + Math.max(0, slice.value), 0);
  const diameter = Math.min(size.width, size.height);
  const outerRadius = Math.max(0, diameter / 2 - SLICE_BORDER_WIDTH);
  const innerRadius = outerRadius * CUTOUT_RATIO;
  const cx = size.width / 2;
  const cy = size.height / 2;
  const gapAngle = outerRadius > 0 ? SLICE_SPACING_PX / outerRadius : 0;

  interface SliceSpan {
    slice: DoughnutSlice;
    index: number;
    start: number;
    end: number;
  }
  const spans: SliceSpan[] = [];
  if (total > 0) {
    let cursor = 0;
    slices.forEach((slice, index) => {
      const span = (Math.max(0, slice.value) / total) * Math.PI * 2;
      spans.push({ slice, index, start: cursor, end: cursor + span });
      cursor += span;
    });
  }

  const activateAt = (clientX: number, clientY: number): void => {
    const element = ref.current;
    if (!element || total <= 0) return;
    const rect = element.getBoundingClientRect();
    const dx = clientX - rect.left - cx;
    const dy = clientY - rect.top - cy;
    const distance = Math.hypot(dx, dy);
    if (distance < innerRadius || distance > outerRadius + SLICE_BORDER_WIDTH) {
      setActive(null);
      return;
    }
    const angle = (Math.atan2(dx, -dy) + Math.PI * 2) % (Math.PI * 2);
    const found = spans.find((span) => angle >= span.start && angle < span.end);
    setActive(found ? found.index : null);
  };

  const activeSpan = active !== null ? spans.find((span) => span.index === active) : undefined;
  const tooltipPoint =
    activeSpan !== undefined
      ? polarPoint(cx, cy, (innerRadius + outerRadius) / 2, (activeSpan.start + activeSpan.end) / 2)
      : null;

  return (
    <div
      ref={ref}
      className="relative h-full w-full"
      onPointerMove={(event) => activateAt(event.clientX, event.clientY)}
      onPointerDown={(event) => activateAt(event.clientX, event.clientY)}
      onPointerLeave={() => setActive(null)}
    >
      {size.width > 0 && total > 0 && (
        <svg width={size.width} height={size.height} role="img" aria-label={ariaLabel}>
          {spans.map(({ slice, index, start, end }) => {
            if (end - start <= 0) return null;
            const drawStart = end - start > gapAngle ? start + gapAngle / 2 : start;
            const drawEnd = end - start > gapAngle ? end - gapAngle / 2 : end;
            return (
              <path
                key={index}
                d={donutSlicePath(cx, cy, outerRadius, innerRadius, drawStart, drawEnd)}
                fill={slice.color}
                stroke={theme.tooltipBg}
                strokeWidth={SLICE_BORDER_WIDTH}
                strokeLinejoin="round"
              />
            );
          })}
        </svg>
      )}
      {activeSpan !== undefined && tooltipPoint !== null && (
        <ChartTooltip
          theme={theme}
          lines={[{ color: activeSpan.slice.color, text: activeSpan.slice.tooltipText }]}
          x={tooltipPoint.x}
          y={tooltipPoint.y}
          containerWidth={size.width}
        />
      )}
    </div>
  );
}
