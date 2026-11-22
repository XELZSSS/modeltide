import { createElement, type ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import RankingNameCell from "./ranking-name-cell";

export interface DataTableColumn<T> {
  id: string;
  header?: string;
  cell: (row: T) => ReactNode;
  align?: "left" | "right";
  width?: number | string;
  hiddenMd?: boolean;
  mobilePrimary?: boolean;
}

export interface RowAccessors<T> {
  getRowId: (row: T) => string;
  getRowName?: (row: T) => string;
}

export const byRowId = <T extends { id: string }>(row: T): string => row.id;

export const byRowName = <T extends { name: string }>(row: T): string => row.name;

export interface NameCellExtras<T> {
  rankOf?: (row: T) => number | null;
  hrefOf?: (row: T) => string | undefined;
}

export interface RowListProps<T> extends RowAccessors<T> {
  pagedData: T[];
  columns: DataTableColumn<T>[];
  isExpandable: boolean;
  expandedRowId?: string | null;
  renderExpandedRow?: (row: T) => ReactNode;
  onToggleExpand?: (rowId: string | null) => void;
}

interface ColOpts {
  width?: number | string;
  hiddenMd?: boolean;
  mobilePrimary?: boolean;
  align?: "left" | "right";
}

export function col<T>(id: string, header: string, cell: (row: T) => ReactNode, opts?: ColOpts): DataTableColumn<T> {
  return { id, header, cell, ...opts };
}

export function trendClass(change: number | null | undefined): string {
  if (change == null || change === 0) return "text-text-tertiary";
  return change > 0 ? "text-success" : "text-destructive";
}

export function rightCol<T>(
  id: string,
  header: string,
  cell: (row: T) => ReactNode,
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
  format: (row: T) => ReactNode,
  opts?: { mobilePrimary?: boolean; hiddenMd?: boolean; emphasis?: keyof typeof MONO_EMPHASIS_CLASS },
): DataTableColumn<T> {
  const className = opts?.emphasis ? MONO_EMPHASIS_CLASS[opts.emphasis] : "ui-mono-value";
  const cell = (row: T): ReactNode => createElement("span", { className }, format(row));
  return rightCol(id, header, cell, { mobilePrimary: opts?.mobilePrimary, hiddenMd: opts?.hiddenMd });
}

export function RightAlignedText({ className, children }: { className?: string; children?: ReactNode }): ReactNode {
  return createElement("p", { className: cn("min-w-0 break-words md:truncate", className) }, children);
}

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
      createElement(RankingNameCell, {
        name: textOf(row),
        title: titleOf(row),
        rank: opts?.rankOf?.(row) ?? null,
        href: opts?.hrefOf?.(row),
      }),
  };
}
