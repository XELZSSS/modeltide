import { useMemo } from "react";
import { ExternalLink } from "@/client/components/ui/icons";
import {
  byRowName,
  col,
  rightCol,
  RightAlignedText,
  type DataTableColumn,
} from "@/client/components/table/table-columns.ts";
import DataTable from "@/client/components/table/data-table";
import PartialNotice from "@/client/components/feedback/partial-notice";
import { useTranslation } from "@/client/i18n";
import { qClosedReleasesList } from "@/client/api/query/catalog";
import { useMalformedGuard } from "@/client/hooks/use-malformed-guard";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { formatDate, safeHref } from "@/shared/utils";
import {
  buildClosedReleaseRows,
  getReleaseRowId,
  getReleaseSearchFields,
  type ReleaseRow,
} from "@/shared/utils/release-feed";

export default function ReleasesData() {
  const { t: translate, lang } = useTranslation();

  const state = qClosedReleasesList.useSuspenseListState();

  useMalformedGuard(state.malformed, "closedReleases");

  const rows = useMemo(() => buildClosedReleaseRows(state.items), [state.items]);

  const dateLabels = useMemo(() => {
    const labels = new Map<string, string>();
    for (const row of rows) labels.set(row.id, formatDate(row.date, lang));
    return labels;
  }, [rows, lang]);

  const columns = useMemo<DataTableColumn<ReleaseRow>[]>(
    () => [
      col("model", translate("model"), (row) => (
        <div className="min-w-0">
          <p className="ui-body font-medium break-words md:truncate" title={row.name}>
            {row.name}
          </p>
          <div className="mt-1.5 flex min-w-0 items-center gap-2 md:hidden">
            <span className="min-w-0 truncate ui-caption">{row.provider}</span>
            <span className="shrink-0 ui-meta">{dateLabels.get(row.id)!}</span>
          </div>
        </div>
      )),
      rightCol(
        "provider",
        translate("provider"),
        (row) => <RightAlignedText className="ui-body">{row.provider}</RightAlignedText>,
        {
          width: "24%",
          hiddenMd: true,
        },
      ),
      rightCol(
        "releaseDate",
        translate("releaseDate"),
        (row) => <span className="ui-mono-value font-normal">{dateLabels.get(row.id)!}</span>,
        { width: "18%", hiddenMd: true },
      ),
    ],
    [translate, dateLabels],
  );

  const renderExpandedRow = (row: ReleaseRow) => {
    const href = safeHref(row.link);
    if (!href) return <p className="ui-caption">{translate("notAvailable")}</p>;
    return (
      <div className="flex flex-col gap-3">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className={`group inline-flex w-fit items-center gap-1.5 ui-body underline-offset-4 ui-motion hoverable:hover:underline ${FOCUS_RING}`}
        >
          {translate("aaModelPage")}
          <ExternalLink
            size={14}
            className="ui-motion [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
          />
        </a>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      {state.partial && <PartialNotice />}
      <DataTable
        data={rows}
        columns={columns}
        captionKey="navReleases"
        getRowId={getReleaseRowId}
        getRowName={byRowName}
        getSearchFields={getReleaseSearchFields}
        renderExpandedRow={renderExpandedRow}
        renderSummary={(count) => <span className="ui-meta tabular-nums">{translate("events", { count })}</span>}
      />
    </div>
  );
}
