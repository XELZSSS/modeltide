import { formatDollar, formatPercent, formatScore, formatTokens } from "@/shared/utils";
import type { CursorBenchEntry } from "@/shared/types";
import type { TFunction } from "@/shared/i18n";
import RankedTableView from "@/client/components/table/ranked-table-view";
import { byRowId, modelNameCol, monoCol, type DataTableColumn } from "@/client/components/table/table-columns.ts";

const getSearchFields = (row: CursorBenchEntry): string[] => [row.model];

function buildCursorBenchColumns(t: TFunction): DataTableColumn<CursorBenchEntry>[] {
  return [
    modelNameCol(t("model"), (row) => row.model, { rankOf: (row) => row.rank }),
    monoCol("score", t("score"), (row) => formatPercent(row.score, t), {
      emphasis: "strong",
      mobilePrimary: true,
    }),
    monoCol("costPerTask", t("costPerTask"), (row) => formatDollar(row.costPerTask, t)),
    monoCol("tokensPerTask", t("tokensPerTask"), (row) => formatTokens(row.tokensPerTask, t), { hiddenMd: true }),
    monoCol("stepsPerTask", t("stepsPerTask"), (row) => formatScore(row.stepsPerTask, t), { hiddenMd: true }),
  ];
}

export default function CursorBenchView({ rows }: { rows: CursorBenchEntry[] }) {
  return (
    <RankedTableView
      rows={rows}
      captionKey="cursorBenchRankings"
      getRowId={byRowId}
      getSearchFields={getSearchFields}
      buildBodyColumns={buildCursorBenchColumns}
    />
  );
}
