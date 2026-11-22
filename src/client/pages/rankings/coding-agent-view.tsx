import { useMemo } from "react";
import type { CodingAgentEntry } from "@/shared/types";
import type { TFunction } from "@/shared/i18n";
import { rankMapOf } from "@/shared/utils/models";
import RankedTableView from "@/client/components/table/ranked-table-view";
import { byRowId, col, modelNameCol, monoCol, type DataTableColumn } from "@/client/components/table/table-columns.ts";

const getSearchFields = (row: CodingAgentEntry): string[] =>
  row.creator == null ? [row.agent] : [row.agent, row.creator];

export default function CodingAgentView({ rows }: { rows: CodingAgentEntry[] }) {
  const ranks = useMemo(() => rankMapOf(rows, (row) => row.id), [rows]);
  const rankOf = (row: CodingAgentEntry): number | null => ranks.get(row.id) ?? null;

  const buildColumns = (t: TFunction): DataTableColumn<CodingAgentEntry>[] => [
    modelNameCol(t("codingAgents"), (row) => row.agent, { rankOf }),
    col("creator", t("creator"), (row) => row.creator ?? t("notAvailable"), { hiddenMd: true }),
    col("agentModel", t("model"), (row) => row.model ?? t("notAvailable")),
    monoCol("score", t("codingAgentIndex"), (row) => String(Math.round(row.score)), {
      emphasis: "strong",
      mobilePrimary: true,
    }),
  ];

  return (
    <RankedTableView
      rows={rows}
      captionKey="codingAgentRankings"
      getRowId={byRowId}
      getSearchFields={getSearchFields}
      buildBodyColumns={buildColumns}
    />
  );
}
