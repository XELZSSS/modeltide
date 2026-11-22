import { h, type VNodeChild } from "vue";
import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { CompareRow, Winner } from "@/client/utils/compare-logic";
import { WinnerValue } from "./winner-marks.ts";

export function makeWinnerRenderer(
  t: TFunction,
  format: (value: number) => string,
): (row: CompareRow<ArtificialAnalysisModel>, model: ArtificialAnalysisModel, winner: Winner | null) => VNodeChild {
  return (row, model, winner) => {
    const value = row.getNumeric(model);
    return typeof value === "number"
      ? h(WinnerValue, { value: format(value), winner })
      : h("span", { class: "text-text-tertiary" }, t("notAvailable"));
  };
}
