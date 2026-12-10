export interface ChartPoint {
  x: number;
  y: number;
}

/**
 * Point on a chart circle. Angles follow the Chart.js convention used by the
 * doughnut and radar charts this replaces: 0 rad at the top (12 o'clock),
 * increasing clockwise.
 */
export function polarPoint(cx: number, cy: number, radius: number, angle: number): ChartPoint {
  return { x: cx + radius * Math.sin(angle), y: cy - radius * Math.cos(angle) };
}

/**
 * SVG path for one doughnut slice between two chart angles. A slice spanning
 * the full circle is drawn as two half arcs on both radii, since a single arc
 * from a point back to itself renders nothing.
 */
export function donutSlicePath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  startAngle: number,
  endAngle: number,
): string {
  const outerStart = polarPoint(cx, cy, outerRadius, startAngle);
  const innerStart = polarPoint(cx, cy, innerRadius, startAngle);
  const span = endAngle - startAngle;
  const largeArc = span > Math.PI ? 1 : 0;
  if (span >= Math.PI * 2 - 1e-9) {
    const midAngle = startAngle + Math.PI;
    const outerMid = polarPoint(cx, cy, outerRadius, midAngle);
    const innerMid = polarPoint(cx, cy, innerRadius, midAngle);
    const outerEnd = polarPoint(cx, cy, outerRadius, endAngle);
    const innerEnd = polarPoint(cx, cy, innerRadius, endAngle);
    return [
      `M ${outerStart.x} ${outerStart.y}`,
      `A ${outerRadius} ${outerRadius} 0 1 1 ${outerMid.x} ${outerMid.y}`,
      `A ${outerRadius} ${outerRadius} 0 1 1 ${outerEnd.x} ${outerEnd.y}`,
      `L ${innerEnd.x} ${innerEnd.y}`,
      `A ${innerRadius} ${innerRadius} 0 1 0 ${innerMid.x} ${innerMid.y}`,
      `A ${innerRadius} ${innerRadius} 0 1 0 ${innerStart.x} ${innerStart.y}`,
      "Z",
    ].join(" ");
  }
  const outerEnd = polarPoint(cx, cy, outerRadius, endAngle);
  const innerEnd = polarPoint(cx, cy, innerRadius, endAngle);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

export function polygonPoints(points: readonly ChartPoint[]): string {
  return points.map((point) => `${point.x},${point.y}`).join(" ");
}

export function tickValues(max: number, step: number): number[] {
  if (step <= 0) return [0, max];
  const count = Math.max(0, Math.round(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
