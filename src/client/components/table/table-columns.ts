import { h, type FunctionalComponent, type VNodeChild } from "vue";
import { cn } from "@/client/utils/cn";
import RankingNameCell from "./ranking-name-cell.vue";

export interface DataTableColumn<T> {
  id: string;
  header?: string;
  cell: (row: T) => VNodeChild;
  align?: "left" | "right";
  width?: number | string;
  hiddenMd?: boolean;
  mobilePrimary?: boolean;
}

export interface RowAccessors<T> {
  getRowId: (row: T) => string;
  getRowName?: (row: T) => string;
}

export interface NameCellExtras<T> {
  rankOf?: (row: T) => number | null;
  hrefOf?: (row: T) => string | undefined;
}

export interface RowListProps<T> extends RowAccessors<T> {
  pagedData: T[];
  columns: DataTableColumn<T>[];
  isExpandable: boolean;
  expandedRowId?: string | null;
  renderExpandedRow?: (row: T) => VNodeChild;
}

export type RowListEmits = { toggleExpand: [rowId: string | null] };

interface ColOpts {
  width?: number | string;
  hiddenMd?: boolean;
  mobilePrimary?: boolean;
  align?: "left" | "right";
}

export function col<T>(id: string, header: string, cell: (row: T) => VNodeChild, opts?: ColOpts): DataTableColumn<T> {
  return { id, header, cell, ...opts };
}

export function trendClass(change: number | null | undefined): string {
  if (change == null || change === 0) return "text-text-tertiary";
  return change > 0 ? "text-success" : "text-destructive";
}

export function rightCol<T>(
  id: string,
  header: string,
  cell: (row: T) => VNodeChild,
  opts?: { hiddenMd?: boolean; width?: number | string; mobilePrimary?: boolean },
): DataTableColumn<T> {
  return col(id, header, cell, { ...opts, align: "right" });
}

const MONO_EMPHASIS_CLASS = {
  strong: "ui-mono-value font-semibold",
  muted: "ui-mono-value font-normal text-text-secondary",
} as const;

export function monoCol<T>(
  id: string,
  header: string,
  format: (row: T) => VNodeChild,
  opts?: { mobilePrimary?: boolean; hiddenMd?: boolean; emphasis?: keyof typeof MONO_EMPHASIS_CLASS },
): DataTableColumn<T> {
  const className = opts?.emphasis ? MONO_EMPHASIS_CLASS[opts.emphasis] : "ui-mono-value";
  const cell = (row: T): VNodeChild => h("span", { class: className }, [format(row)]);
  return rightCol(id, header, cell, { mobilePrimary: opts?.mobilePrimary, hiddenMd: opts?.hiddenMd });
}

export const RightAlignedText: FunctionalComponent<{ class?: string }> = (props, { slots }) =>
  h("p", { class: cn("min-w-0 break-words md:truncate", props.class) }, slots.default?.());

export function modelNameCol<T>(
  header: string,
  textOf: (row: T) => string,
  opts?: NameCellExtras<T> & { width?: number | string; titleOf?: (row: T) => string },
): DataTableColumn<T> {
  const titleOf = opts?.titleOf ?? textOf;
  return {
    id: "model",
    header,
    width: opts?.width ?? "40%",
    cell: (row) =>
      h(RankingNameCell, {
        name: textOf(row),
        title: titleOf(row),
        rank: opts?.rankOf?.(row) ?? null,
        href: opts?.hrefOf?.(row),
      }),
  };
}
