import { createElement } from "react";
import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { DataTableColumn, NameCellExtras } from "@/client/components/table/table-columns.ts";
import CompareModelCell from "./compare-model-cell";

export function modelCol<T, M extends ArtificialAnalysisModel>(
  t: TFunction,
  extras: NameCellExtras<M> | undefined,
  width: number | string,
  modelOf: (row: T) => M,
): DataTableColumn<T> {
  return {
    id: "model",
    header: t("model"),
    width,
    cell: (row) => {
      const model = modelOf(row);
      return createElement(CompareModelCell, {
        model,
        rank: extras?.rankOf?.(model) ?? null,
        href: extras?.hrefOf?.(model),
      });
    },
  };
}
