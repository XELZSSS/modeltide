import { Fragment } from "react";
import { cn } from "@/client/utils/cn";
import { CellView } from "./cell-view.ts";
import { cellClasses, cellInnerClasses } from "./cell-classes.ts";
import ExpandToggle from "./expand-toggle";
import { ExpandedRowPanel } from "./expanded-row-panel.ts";
import type { RowListProps } from "./table-columns.ts";
import { useRowList } from "./use-row-list.ts";

const ROW_CLASS = cn(
  "border-b border-border bg-bg-card last:border-b-0",
  "ui-anim-swap",
  "hoverable:hover:bg-surface-hover",
);

const ROW_CLASS_EXPANDED = cn(
  "border-b border-border bg-bg-secondary",
  "ui-anim-swap",
  "hoverable:hover:bg-surface-hover",
);

export default function DesktopTableBody<T extends object>(props: RowListProps<T>) {
  const { columns, isExpandable, onToggleExpand } = props;
  const { rows, renderExpanded } = useRowList(props);
  return (
    <tbody>
      {rows.map((item, idx) => (
        <Fragment key={item.id}>
          <tr className={item.expanded ? ROW_CLASS_EXPANDED : cn(ROW_CLASS, idx % 2 === 1 && "bg-bg-secondary/50")}>
            {columns.map((col, colIdx) => (
              <td key={col.id} className={cellClasses(col)} style={{ width: col.width }}>
                <div className={cellInnerClasses(col)}>
                  {isExpandable && colIdx === 0 && (
                    <ExpandToggle
                      rowId={item.id}
                      rowName={item.name}
                      isExpanded={item.expanded}
                      onToggleExpand={onToggleExpand}
                    />
                  )}
                  <CellView render={col.cell} row={item.row} />
                </div>
              </td>
            ))}
          </tr>
          {item.expanded && isExpandable && (
            <tr className="border-b border-border bg-bg-secondary last:border-b-0">
              <td colSpan={columns.length}>
                <ExpandedRowPanel rowId={item.id} rowName={item.name}>
                  <CellView render={renderExpanded} row={item.row} />
                </ExpandedRowPanel>
              </td>
            </tr>
          )}
        </Fragment>
      ))}
    </tbody>
  );
}
