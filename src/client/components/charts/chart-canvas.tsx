import { useEffect, useRef, type CanvasHTMLAttributes, type ReactNode } from "react";
import { Chart, type ChartData, type ChartOptions, type ChartType } from "chart.js";
import { cn } from "@/client/utils/cn";
import { CHART_HEIGHT } from "@/client/charts/theme";

function withoutDataAnimation(options: ChartOptions): ChartOptions {
  return { ...options, animation: { duration: 0 } };
}

export default function ChartCanvas({
  type,
  data,
  options,
  ...canvasProps
}: { type: ChartType; data: ChartData; options?: ChartOptions } & CanvasHTMLAttributes<HTMLCanvasElement>) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);
  const typeRef = useRef<ChartType | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = chartRef.current;
    if (chart === null || typeRef.current !== type) {
      chart?.destroy();
      chartRef.current = new Chart(canvas, { type, data, options: withoutDataAnimation(options ?? {}) });
      typeRef.current = type;
      return;
    }
    chart.data = data;
    if (options) chart.options = withoutDataAnimation(options);
    chart.update("none");
  }, [type, data, options]);

  useEffect(
    () => () => {
      chartRef.current?.destroy();
      chartRef.current = null;
      typeRef.current = null;
    },
    [],
  );

  return <canvas ref={canvasRef} {...canvasProps} />;
}

export function ChartFrame({ height = CHART_HEIGHT, children }: { height?: string; children?: ReactNode }) {
  return (
    <div className={cn("w-full min-w-0 overflow-hidden", height)}>
      <figure className="relative h-full [&_canvas]:block">{children}</figure>
    </div>
  );
}
