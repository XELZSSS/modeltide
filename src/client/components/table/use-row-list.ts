import type { ReactNode } from "react";
import type { RowListProps } from "./table-columns";

interface RowListItem<T> {
  row: T;
  id: string;
  name: string;
  expanded: boolean;
}

export function rowKeyOf<T extends object>(getRowId: (row: T) => string, row: T, index: number): string {
  return getRowId(row) || `row-${index}`;
}

export function useRowList<T extends object>(
  props: RowListProps<T>,
): {
  rows: RowListItem<T>[];
  renderExpanded: (row: T) => ReactNode;
} {
  const { pagedData, getRowId, getRowName, expandedRowId, renderExpandedRow } = props;
  const rows = pagedData.map((row, index) => {
    const id = rowKeyOf(getRowId, row, index);
    return { row, id, name: getRowName?.(row) ?? id, expanded: expandedRowId === id };
  });
  const renderExpanded = (row: T): ReactNode => renderExpandedRow?.(row);
  return { rows, renderExpanded };
}
