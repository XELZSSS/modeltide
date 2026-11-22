import { h, type FunctionalComponent } from "vue";
import { cn } from "@/client/utils/cn";
import { cellClasses, cellInnerClasses, type HeaderColumn } from "./cell-classes.ts";

export const TableHeader: FunctionalComponent<{ columns: HeaderColumn[]; isExpandable: boolean }> = (props) =>
  h(
    "thead",
    h(
      "tr",
      props.columns.map((col, colIdx) =>
        h(
          "th",
          {
            key: col.id,
            scope: "col",
            class: cn(cellClasses(col), "ui-table-header", "sticky top-0 z-10 border-b border-border bg-bg-card"),
            style: { width: col.width },
          },
          h("div", { class: cellInnerClasses(col) }, [
            props.isExpandable && colIdx === 0 ? h("span", { class: "w-7 shrink-0", "aria-hidden": "true" }) : null,
            col.header ? h("span", { class: "truncate", title: col.header }, col.header) : null,
          ]),
        ),
      ),
    ),
  );
