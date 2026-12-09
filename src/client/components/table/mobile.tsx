import { useMemo } from "react";
import { cn } from "@/client/utils/cn";
import type { DataTableColumn, RowListProps } from "./table-columns.ts";
import { CellView } from "./cell-view.ts";
import ExpandToggle from "./expand-toggle";
import { ExpandedRowPanel } from "./expanded-row-panel.ts";
import { useRowList } from "./use-row-list.ts";

interface MobileColumnLayout<T> {
  primaryCol?: DataTableColumn<T>;
  mainStatCol?: DataTableColumn<T>;
  secondaryCols: DataTableColumn<T>[];
}

const CARD_CLASS = cn("ui-card overflow-hidden", "ui-anim-swap", "hoverable:hover:border-text-tertiary/40");

const CARD_CLASS_EXPANDED = cn(
  "ui-card overflow-hidden",
  "ui-anim-swap",
  "hoverable:hover:border-text-tertiary/40",
  "border-text-tertiary/40",
);

function resolveMobileColumns<T>(columns: DataTableColumn<T>[]): MobileColumnLayout<T> {
  const primaryCol = columns.find((col) => !col.hiddenMd) ?? columns[0];
  const others = columns.filter((col) => col !== primaryCol);
  const mainStatCol = others.find((col) => col.mobilePrimary) ?? others.find((col) => !col.hiddenMd);
  return { primaryCol, mainStatCol, secondaryCols: others.filter((col) => !col.hiddenMd && col !== mainStatCol) };
}

export default function MobileTableBody<T extends object>(props: RowListProps<T>) {
  const { columns, isExpandable, onToggleExpand } = props;
  const layout = useMemo(() => resolveMobileColumns(columns), [columns]);
  const { rows, renderExpanded } = useRowList(props);
  return (
    <div className="flex flex-col gap-3">
      {rows.map((item) => (
        <div key={item.id} className={item.expanded ? CARD_CLASS_EXPANDED : CARD_CLASS}>
          <div className="flex min-w-0 items-start gap-2 p-4">
            {isExpandable && (
              <ExpandToggle
                rowId={item.id}
                rowName={item.name}
                isExpanded={item.expanded}
                size={16}
                onToggleExpand={onToggleExpand}
              />
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex min-w-0 items-start gap-2">
                {layout.primaryCol && (
                  <div className="min-w-0 flex-1">
                    <CellView render={layout.primaryCol.cell} row={item.row} />
                  </div>
                )}
                {layout.mainStatCol && (
                  <div className="flex max-w-[45%] shrink-0 flex-col items-end gap-0.5">
                    {layout.mainStatCol.header && (
                      <span className="text-right ui-meta leading-tight">{layout.mainStatCol.header}</span>
                    )}
                    <div className="min-w-0 text-right ui-mono-value font-semibold [overflow-wrap:anywhere]">
                      <CellView render={layout.mainStatCol.cell} row={item.row} />
                    </div>
                  </div>
                )}
              </div>
              {layout.secondaryCols.length > 0 && (
                <div className="grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/60 pt-3">
                  {layout.secondaryCols.map((col) => (
                    <div key={col.id} className="flex min-w-0 flex-col gap-0.5">
                      {col.header && <span className="ui-meta">{col.header}</span>}
                      <div className="min-w-0 ui-body break-words">
                        <CellView render={col.cell} row={item.row} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          {item.expanded && isExpandable && (
            <ExpandedRowPanel rowId={item.id} rowName={item.name} className="border-t border-border bg-bg-secondary">
              <CellView render={renderExpanded} row={item.row} />
            </ExpandedRowPanel>
          )}
        </div>
      ))}
    </div>
  );
}
