import type { ReactNode } from "react";
import { baseModelName } from "@/shared/utils/models";

interface RankedRow {
  label: string;
  valueLabel?: string;
  color?: string;
}

interface RankedListRowsProps<T extends RankedRow> {
  rows: T[];
  renderLabel?: (row: T) => ReactNode;
  renderValue?: (row: T) => ReactNode;
}

export default function RankedListRows<T extends RankedRow>({
  rows,
  renderLabel,
  renderValue,
}: RankedListRowsProps<T>) {
  return (
    <div className="flex flex-1 flex-col justify-between">
      {rows.map((row, i) => (
        <div key={`${row.label}#${i + 1}`} className="flex min-h-10 min-w-0 items-center gap-3">
          <span className="w-6 shrink-0 text-center ui-meta font-medium tabular-nums">{i + 1}</span>
          {renderLabel ? (
            renderLabel(row)
          ) : (
            <span className="min-w-0 flex-1 ui-body break-words md:truncate" title={row.label}>
              {baseModelName(row.label)}
            </span>
          )}
          {renderValue ? renderValue(row) : <span className="shrink-0 ui-mono-value">{row.valueLabel}</span>}
        </div>
      ))}
    </div>
  );
}
