import { createElement, type ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { cellClasses, cellInnerClasses, type HeaderColumn } from "./cell-classes.ts";

export function TableHeader({ columns, isExpandable }: { columns: HeaderColumn[]; isExpandable: boolean }): ReactNode {
  return createElement(
    "thead",
    null,
    createElement(
      "tr",
      null,
      columns.map((col, colIdx) =>
        createElement(
          "th",
          {
            key: col.id,
            scope: "col",
            className: cn(
              cellClasses(col),
              "ui-table-header",
              "sticky top-0 z-10 border-b border-border bg-bg-secondary",
            ),
            style: { width: col.width },
          },
          createElement(
            "div",
            { className: cellInnerClasses(col) },
            isExpandable && colIdx === 0
              ? createElement("span", { className: "w-7 shrink-0", "aria-hidden": "true" })
              : null,
            col.header ? createElement("span", { className: "truncate", title: col.header }, col.header) : null,
          ),
        ),
      ),
    ),
  );
}
