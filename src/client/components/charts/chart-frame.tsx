import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { CHART_HEIGHT } from "@/client/charts/theme";

export default function ChartFrame({ height = CHART_HEIGHT, children }: { height?: string; children?: ReactNode }) {
  return (
    <div className={cn("w-full min-w-0 overflow-hidden", height)}>
      <figure className="relative h-full [&_canvas]:block">{children}</figure>
    </div>
  );
}
