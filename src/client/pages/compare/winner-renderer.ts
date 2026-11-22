import { createElement, type ReactNode } from "react";
import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { CompareRow, Winner } from "@/client/utils/compare-logic";
import { WinnerValue } from "./winner-marks";

export function makeWinnerRenderer(
  t: TFunction,
  format: (value: number) => string,
): (row: CompareRow<ArtificialAnalysisModel>, model: ArtificialAnalysisModel, winner: Winner | null) => ReactNode {
  return (row, model, winner) => {
    const value = row.getNumeric(model);
    return typeof value === "number"
      ? createElement(WinnerValue, { value: format(value), winner })
      : createElement("span", { className: "text-text-tertiary" }, t("notAvailable"));
  };
}
