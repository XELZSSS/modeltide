import { createElement, type ReactNode } from "react";
import { TrendingDown, TrendingUp } from "@/client/components/ui/icons";
import { cn } from "@/client/utils/cn";
import type { Winner } from "@/client/utils/compare-logic";

export function WinnerMark(): ReactNode {
  return createElement(TrendingUp, { size: 12, className: "inline ml-0.5 text-success", "aria-hidden": "true" });
}

export function WinnerValue({ value, winner }: { value: string; winner: Winner | null }): ReactNode {
  return createElement(
    "span",
    {
      className: cn(
        "font-mono tabular-nums",
        winner === "win" && "font-semibold text-success",
        winner === "loss" && "text-destructive",
      ),
    },
    value,
    winner === "win" ? createElement(WinnerMark) : null,
    winner === "loss"
      ? createElement(TrendingDown, { size: 12, className: "inline ml-0.5 text-destructive", "aria-hidden": "true" })
      : null,
  );
}
