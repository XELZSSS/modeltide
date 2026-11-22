import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";

const STAT_GRID_COLS = { 2: "grid-cols-2", 4: "grid-cols-2 md:grid-cols-4" } as const;

interface StatGridProps {
  columns?: 2 | 4;
  children?: ReactNode;
}

export default function StatGrid({ columns = 4, children }: StatGridProps) {
  return <div className={cn("grid gap-3 sm:gap-4", STAT_GRID_COLS[columns])}>{children}</div>;
}
