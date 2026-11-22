import type { ReactNode } from "react";

export function CellView<T>(cellProps: { render: (row: T) => ReactNode; row: T }): ReactNode {
  return cellProps.render(cellProps.row);
}
