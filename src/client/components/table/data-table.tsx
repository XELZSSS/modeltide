import { useMemo, useState, type ReactNode } from "react";
import EmptyState from "@/client/components/feedback/empty-state";
import Pagination from "@/client/components/navigation/pagination";
import Button from "@/client/components/ui/button";
import { useTranslation } from "@/client/i18n";
import { useDevice } from "@/client/device";
import { filterByTerm, foldSearchStr } from "@/client/search/match";
import { useRouteSearchTerm } from "@/client/hooks/use-route-search-term";
import type { DataTableColumn, RowAccessors } from "./table-columns.ts";
import type { TranslationKey } from "@/shared/i18n";
import { DEFAULT_PAGE_SIZE, MOBILE_PAGE_SIZE, usePagedData } from "./paging.ts";
import { rowKeyOf } from "./use-row-list.ts";
import DesktopTableBody from "./desktop";
import { TableHeader } from "./table-header.ts";
import MobileTableBody from "./mobile";

interface DataTableProps<T> extends RowAccessors<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  captionKey: TranslationKey;
  getSearchFields: (row: T) => (string | null | undefined)[];
  renderExpandedRow?: (row: T) => ReactNode;
  renderSummary?: (count: number) => ReactNode;
  onToggleExpand?: (rowId: string | null) => void;
}

export default function DataTable<T extends object>({
  data,
  columns,
  captionKey,
  getRowId,
  getRowName,
  getSearchFields,
  renderExpandedRow,
  renderSummary,
  onToggleExpand,
}: DataTableProps<T>) {
  const isMobile = useDevice();
  const { t } = useTranslation();
  const { term, setTerm } = useRouteSearchTerm();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => filterByTerm(data, term, getSearchFields), [data, term, getSearchFields]);
  const duplicateColumnId = useMemo(() => {
    const seen = new Set<string>();
    for (const column of columns) {
      if (seen.has(column.id)) return column.id;
      seen.add(column.id);
    }
    return null;
  }, [columns]);
  if (duplicateColumnId !== null) {
    throw new Error(`DataTable: column id "${duplicateColumnId}" is declared twice`);
  }
  const foldedTerm = foldSearchStr(term);
  const emptyMessage = foldedTerm === "" ? t("noData") : t("noResults");
  const isExpandable = renderExpandedRow != null;
  const { dedupedData, page, totalPages, pagedData, goToPage } = usePagedData(
    filtered,
    getRowId,
    isMobile ? MOBILE_PAGE_SIZE : DEFAULT_PAGE_SIZE,
    foldedTerm,
  );

  const expandedRowId =
    expandedId != null && pagedData.some((row, index) => rowKeyOf(getRowId, row, index) === expandedId)
      ? expandedId
      : null;

  const handleToggleExpand = (next: string | null): void => {
    setExpandedId(next);
    onToggleExpand?.(next);
  };

  const bodyProps = {
    pagedData,
    columns,
    getRowId,
    getRowName,
    isExpandable,
    expandedRowId,
    renderExpandedRow,
    onToggleExpand: handleToggleExpand,
  };

  const handlePageChange = (next: number): void => {
    goToPage(next);
    setExpandedId(null);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {renderSummary?.(dedupedData.length)}
      {dedupedData.length === 0 ? (
        <EmptyState
          message={emptyMessage}
          action={
            foldedTerm !== "" ? (
              <Button variant="outline" size="sm" onClick={() => setTerm("")}>
                {t("clear")}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          {isMobile ? (
            <MobileTableBody {...bodyProps} />
          ) : (
            <div className="ui-card overflow-x-auto overflow-y-clip">
              <table className="w-full table-fixed ui-body">
                <caption className="sr-only">{t(captionKey)}</caption>
                <TableHeader columns={columns} isExpandable={isExpandable} />
                <DesktopTableBody {...bodyProps} />
              </table>
            </div>
          )}
          <Pagination page={page} totalPages={totalPages} onChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
