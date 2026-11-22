import { useMemo, type ReactNode } from "react";
import { useTranslation } from "@/client/i18n";
import type { TFunction, TranslationKey } from "@/shared/i18n";
import SearchableDataTable from "./data-table";
import type { DataTableColumn, RowAccessors } from "./table-columns.ts";

export default function RankedTableView<T extends object>({
  rows,
  captionKey,
  getRowId,
  getRowName,
  getSearchFields,
  buildBodyColumns,
  renderExpandedRow,
  onToggleExpand,
}: RowAccessors<T> & {
  rows: T[];
  captionKey: TranslationKey;
  getSearchFields: (row: T) => (string | null | undefined)[];
  buildBodyColumns: (t: TFunction) => DataTableColumn<T>[];
  renderExpandedRow?: (row: T) => ReactNode;
  onToggleExpand?: (rowId: string | null) => void;
}) {
  const { t } = useTranslation();
  const columns = useMemo(() => buildBodyColumns(t), [buildBodyColumns, t]);
  return (
    <SearchableDataTable
      data={rows}
      columns={columns}
      captionKey={captionKey}
      getRowId={getRowId}
      getRowName={getRowName}
      getSearchFields={getSearchFields}
      renderExpandedRow={renderExpandedRow}
      onToggleExpand={onToggleExpand}
    />
  );
}
