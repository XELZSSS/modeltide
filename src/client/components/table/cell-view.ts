import type { VNodeChild } from "vue";

export function RenderView(viewProps: { render: () => VNodeChild }): VNodeChild {
  return viewProps.render();
}

export function CellView<T>(cellProps: { render: (row: T) => VNodeChild; row: T }): VNodeChild {
  return cellProps.render(cellProps.row);
}
