import { cn } from "@/client/utils/cn";
import { ROW_PADDING } from "@/client/nav/layout";
import type { DataTableColumn } from "./table-columns.ts";

export type HeaderColumn = Pick<DataTableColumn<never>, "id" | "header" | "width" | "hiddenMd" | "align">;

const outerClassCache = new WeakMap<HeaderColumn, string>();
const innerClassCache = new WeakMap<HeaderColumn, string>();

export function cellClasses(col: HeaderColumn): string {
  const cached = outerClassCache.get(col);
  if (cached !== undefined) return cached;
  const value = cn(ROW_PADDING, col.hiddenMd && "hidden md:table-cell");
  outerClassCache.set(col, value);
  return value;
}

export function cellInnerClasses(col: HeaderColumn): string {
  const cached = innerClassCache.get(col);
  if (cached !== undefined) return cached;
  const value = cn("flex min-w-0 items-center gap-2 [&>*]:min-w-0", col.align === "right" && "justify-end text-right");
  innerClassCache.set(col, value);
  return value;
}
