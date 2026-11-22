import { useMemo } from "react";
import type { DataTableColumn, NameCellExtras } from "@/client/components/table/table-columns.ts";
import type { TFunction } from "@/shared/i18n";
import { modelDetailHref, rankMapOf } from "@/shared/utils/models";
import type { ModelSource } from "@/shared/types";

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

export function useRankExtras<T>(
  rows: Getter<readonly T[]>,
  idOf: (row: T) => string,
  source: ModelSource,
): NameCellExtras<T> {
  const list = valueOf(rows);
  return useMemo<NameCellExtras<T>>(() => {
    const ranks = rankMapOf(list, idOf);
    return {
      rankOf: (row) => ranks.get(idOf(row)) ?? null,
      hrefOf: (row) => modelDetailHref(source, idOf(row)),
    };
  }, [list, idOf, source]);
}

export function useRankedColumns<T>(
  rows: Getter<readonly T[]>,
  idOf: (row: T) => string,
  source: ModelSource,
  build: (t: TFunction, extras: NameCellExtras<T>) => DataTableColumn<T>[],
): (t: TFunction) => DataTableColumn<T>[] {
  const extras = useRankExtras(rows, idOf, source);
  return (t) => build(t, extras);
}
