import { formatShortNumber, orNA } from "@/shared/utils";
import { shortModelId } from "@/shared/utils/models";
import { useRankedColumns } from "@/client/hooks/use-rank-extras";
import type { OpenSourceModelEntry } from "@/shared/types";
import RankedTableView from "@/client/components/table/ranked-table-view";
import {
  byRowId,
  modelNameCol,
  monoCol,
  rightCol,
  type DataTableColumn,
  type NameCellExtras,
} from "@/client/components/table/table-columns.ts";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import type { TFunction } from "@/shared/i18n";
import OpenSourceExpandedRow from "./os/open-source-expanded-row";

function buildOpenSourceColumns(
  t: TFunction,
  extras: NameCellExtras<OpenSourceModelEntry>,
): DataTableColumn<OpenSourceModelEntry>[] {
  return [
    modelNameCol(t("model"), (item) => shortModelId(item.id), { ...extras, titleOf: (item) => item.id }),
    monoCol("downloads", t("downloads"), (item) => formatShortNumber(item.downloads, t("notAvailable")), {
      emphasis: "strong",
    }),
    monoCol("likes", t("likes"), (item) => formatShortNumber(item.likes, t("notAvailable"))),
    rightCol("license", t("license"), (item) => <span className="ui-body">{orNA(item.license, t)}</span>),
  ];
}

export default function OpenSourceView({ rankings }: { rankings: OpenSourceModelEntry[] }) {
  const buildColumns = useRankedColumns(rankings, byRowId, "os", buildOpenSourceColumns);

  return (
    <RankedTableView
      rows={rankings}
      captionKey="openSourceRankings"
      getRowId={byRowId}
      getSearchFields={SEARCH_FIELDS.os}
      buildBodyColumns={buildColumns}
      renderExpandedRow={(row) => <OpenSourceExpandedRow model={row} />}
    />
  );
}
