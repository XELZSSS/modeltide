import { formatDollar, formatDurationMs, formatScore } from "@/shared/utils";
import type { DecisionIndexEntry } from "@/shared/types";
import type { TFunction } from "@/shared/i18n";
import { useRankedColumns } from "@/client/hooks/use-rank-extras";
import RankedTableView from "@/client/components/table/ranked-table-view";
import {
  modelNameCol,
  monoCol,
  rightCol,
  RightAlignedText,
  byRowId,
  byRowName,
  type DataTableColumn,
  type NameCellExtras,
} from "@/client/components/table/table-columns.ts";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import DecisionFacts from "@/client/pages/model/decision-facts";

function buildDecisionColumns(
  tf: TFunction,
  extras: NameCellExtras<DecisionIndexEntry>,
): DataTableColumn<DecisionIndexEntry>[] {
  return [
    modelNameCol(tf("model"), byRowName, { width: "45%", ...extras }),
    monoCol("index", tf("decisionIndex"), (row) => formatScore(row.index, tf), {
      mobilePrimary: true,
      emphasis: "strong",
    }),
    monoCol("costPerTask", tf("costPerTask"), (row) => formatDollar(row.costPerTaskUsd, tf), {
      emphasis: "muted",
    }),
    monoCol("timePerTask", tf("timePerTask"), (row) => formatDurationMs(row.timePerTaskMs, tf), {
      emphasis: "muted",
    }),
    rightCol("creator", tf("creator"), (row) => (
      <RightAlignedText className="ui-caption">{row.creator || tf("unknown")}</RightAlignedText>
    )),
  ];
}

export default function DecisionView({ rankings }: { rankings: DecisionIndexEntry[] }) {
  const buildColumns = useRankedColumns(rankings, byRowId, "decision", buildDecisionColumns);

  return (
    <RankedTableView
      rows={rankings}
      captionKey="decisionRankings"
      getRowId={byRowId}
      getRowName={byRowName}
      getSearchFields={SEARCH_FIELDS.decision}
      buildBodyColumns={buildColumns}
      renderExpandedRow={(row) => <DecisionFacts entry={row} />}
    />
  );
}
