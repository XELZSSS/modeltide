import RankedTableView from "@/client/components/table/ranked-table-view";
import {
  byRowId,
  byRowName,
  modelNameCol,
  monoCol,
  rightCol,
  trendClass,
  RightAlignedText,
  type DataTableColumn,
  type NameCellExtras,
} from "@/client/components/table/table-columns.ts";
import OpenRouterModelDetail from "@/client/pages/model/openrouter-detail";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import { cn } from "@/client/utils/cn";
import { formatShortNumber, formatTrend } from "@/shared/utils";
import { useRankedColumns } from "@/client/hooks/use-rank-extras";
import type { TFunction } from "@/shared/i18n";
import type { OpenRouterRankEntry } from "@/shared/types";

function buildOpenRouterBodyColumns(
  t: TFunction,
  extras: NameCellExtras<OpenRouterRankEntry>,
): DataTableColumn<OpenRouterRankEntry>[] {
  return [
    modelNameCol(t("model"), (item) => item.name, { width: "45%", ...extras }),
    monoCol("totalTokens", t("totalTokens"), (item) => formatShortNumber(item.totalTokens, t("notAvailable")), {
      mobilePrimary: true,
      emphasis: "strong",
    }),
    monoCol("inputTokens", t("inputTokens"), (item) => formatShortNumber(item.promptTokens, t("notAvailable")), {
      emphasis: "strong",
    }),
    monoCol("outputTokens", t("outputTokens"), (item) => formatShortNumber(item.completionTokens, t("notAvailable")), {
      emphasis: "strong",
    }),
    monoCol("requests", t("requests"), (item) => formatShortNumber(item.requestCount, t("notAvailable")), {
      emphasis: "muted",
    }),
    rightCol("creator", t("creator"), (item) => (
      <RightAlignedText className="ui-caption">{item.creator || t("unknown")}</RightAlignedText>
    )),
    rightCol("trend", t("trend"), (item) => (
      <span className={cn(trendClass(item.change), "inline-block font-mono ui-caption tabular-nums")}>
        {formatTrend(item.change, t)}
      </span>
    )),
  ];
}

export default function OpenRouterRankingsView({ rows }: { rows: OpenRouterRankEntry[] }) {
  const buildColumns = useRankedColumns(rows, byRowId, "or", buildOpenRouterBodyColumns);

  return (
    <RankedTableView
      rows={rows}
      captionKey="openRouterRankings"
      getRowId={byRowId}
      getRowName={byRowName}
      getSearchFields={SEARCH_FIELDS.or}
      buildBodyColumns={buildColumns}
      renderExpandedRow={(row) => <OpenRouterModelDetail model={row} />}
    />
  );
}
