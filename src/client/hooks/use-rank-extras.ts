import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from "vue";
import type { DataTableColumn, NameCellExtras } from "@/client/components/table/table-columns.ts";
import type { TFunction } from "@/shared/i18n";
import { modelDetailHref, rankMapOf } from "@/shared/utils/models";
import type { ModelSource } from "@/shared/types";

export function useRankExtras<T>(
  rows: MaybeRefOrGetter<readonly T[]>,
  idOf: (row: T) => string,
  source: ModelSource,
): ComputedRef<NameCellExtras<T>> {
  return computed<NameCellExtras<T>>(() => {
    const ranks = rankMapOf(toValue(rows), idOf);
    return {
      rankOf: (row) => ranks.get(idOf(row)) ?? null,
      hrefOf: (row) => modelDetailHref(source, idOf(row)),
    };
  });
}

export function useRankedColumns<T>(
  rows: MaybeRefOrGetter<readonly T[]>,
  idOf: (row: T) => string,
  source: ModelSource,
  build: (t: TFunction, extras: NameCellExtras<T>) => DataTableColumn<T>[],
): (t: TFunction) => DataTableColumn<T>[] {
  const extras = useRankExtras(rows, idOf, source);
  return (t) => build(t, extras.value);
}
