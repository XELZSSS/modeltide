import { useMemo } from "react";
import { useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import SearchableDataTable from "@/client/components/table/data-table";
import { col, monoCol, rightCol, type DataTableColumn } from "@/client/components/table/table-columns.ts";
import LabeledDot from "@/client/components/ui/labeled-dot";
import { useTranslation } from "@/client/i18n";
import { formatPricePerMillion, formatScore, formatSpeed } from "@/shared/utils";
import { type ProviderStats } from "@/shared/utils/models";
import { providerStatsOf } from "./provider-stats";

const getProviderRowId = (p: ProviderStats): string => p.name;
const getProviderSearchFields = (p: ProviderStats): string[] => [p.name];

export default function ProviderCompareTab() {
  const state = useSuspenseArtificialRankingsState();
  const { t } = useTranslation();

  const providerStats = useMemo(() => providerStatsOf(state.items, t), [state.items, t]);

  const columns = useMemo<DataTableColumn<ProviderStats>[]>(
    () => [
      col("name", t("provider"), (p) => (
        <LabeledDot color={p.color} title={p.name}>
          {p.name}
        </LabeledDot>
      )),
      monoCol("count", t("modelCount"), (p) => p.count),
      monoCol("avgIntelligence", t("avgIntelligence"), (p) => formatScore(p.avgIntelligence, t), {
        mobilePrimary: true,
      }),
      monoCol("avgPrice", t("avgPrice"), (p) => formatPricePerMillion(p.avgInputPrice, t)),
      rightCol("avgSpeed", t("avgSpeed"), (p) => (
        <span className="ui-body">
          {p.avgSpeed != null ? `${formatSpeed(p.avgSpeed, t)} ${t("tokensPerSecond")}` : t("notAvailable")}
        </span>
      )),
    ],
    [t],
  );

  return (
    <TabStateShell state={state} domain="artificialIndex">
      <SearchableDataTable
        columns={columns}
        data={providerStats}
        captionKey="providerCompare"
        getRowId={getProviderRowId}
        getSearchFields={getProviderSearchFields}
      />
    </TabStateShell>
  );
}
