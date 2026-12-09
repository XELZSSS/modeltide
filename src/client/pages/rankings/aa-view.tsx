import { useMemo } from "react";
import { navigate } from "@/client/router/navigation";
import { useTranslation } from "@/client/i18n";
import { useClientTab } from "@/client/hooks/use-client-tab";
import { VIEW_PARAM } from "@/client/nav/nav-config";
import { PATHS } from "@/client/router/paths";
import { useCompareStore, useCostStore } from "@/client/stores";
import { useCompareModels, usePruneCompareIds } from "@/client/hooks/use-compare-models";
import { usePricingMaps } from "@/client/hooks/use-pricing-maps";
import { useRankExtras } from "@/client/hooks/use-rank-extras";
import CompareChipBar from "@/client/components/navigation/compare-chip-bar";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import SegmentedGroup from "@/client/components/ui/segmented-group";
import TabButton from "@/client/components/navigation/tab-button";
import { useRovingRadio } from "@/client/components/navigation/tabs";
import SearchableDataTable from "@/client/components/table/data-table";
import AaDetail from "@/client/pages/model/aa-detail";
import { modelId } from "@/shared/utils/models";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { buildRankingColumns } from "./aa/aa-rank-columns";
import { buildPricingColumns, type PricingRow } from "./aa/aa-price-columns";

const EMPTY_MODELS: ArtificialAnalysisModel[] = [];
Object.freeze(EMPTY_MODELS);

const VIEW_MODES = ["rankings", "pricing"] as const;

const modelRowName = (m: ArtificialAnalysisModel): string => m.name || m.slug || modelId(m);
const getAARowId = (model: ArtificialAnalysisModel): string => modelId(model);
const getAARowName = (model: ArtificialAnalysisModel): string => modelRowName(model);
const getPricingRowId = (row: PricingRow): string => modelId(row.model);
const getPricingRowName = (row: PricingRow): string => modelRowName(row.model);
const getPricingSearchFields = (row: PricingRow): (string | null | undefined)[] => SEARCH_FIELDS.aa(row.model);

interface AaViewProps {
  rankings: ArtificialAnalysisModel[];
  partial?: boolean;
}

export default function AaView({ rankings, partial = false }: AaViewProps) {
  const { t } = useTranslation();
  const store = useCompareStore();
  const costValues = useCostStore((state) => state.values);
  const [viewMode, setViewMode] = useClientTab(VIEW_PARAM, VIEW_MODES, VIEW_MODES[0]);

  const { tabIndexFor: viewTabIndex, onKeydown: onViewKeydown } = useRovingRadio({
    items: () => VIEW_MODES,
    activeId: () => viewMode,
    elementId: (id) => `view-mode-${id}`,
    select: (id) => setViewMode(id),
  });

  const pricingMode = viewMode === "pricing";
  const pricingModels = pricingMode ? rankings : EMPTY_MODELS;

  const pricing = usePricingMaps(pricingModels, costValues);
  const comparedModels = useCompareModels(rankings);

  usePruneCompareIds(rankings, undefined, partial);

  const viewItems = useMemo(
    () => [
      { id: "rankings" as const, label: t("modelRankings") },
      { id: "pricing" as const, label: t("pricing") },
    ],
    [t],
  );

  const rankedRows = useMemo(() => rankings.filter((model) => model.intelligence_index != null), [rankings]);
  const rowExtras = useRankExtras(rankedRows, modelId, "aa");

  const rankingColumns = useMemo(() => buildRankingColumns(t, rowExtras), [t, rowExtras]);
  const pricingColumns = useMemo(
    () => buildPricingColumns(t, pricing.effectivePricing, rowExtras),
    [t, pricing.effectivePricing, rowExtras],
  );

  const pricingRows = useMemo<PricingRow[]>(
    () => rankings.map((model) => ({ model, estimate: pricing.costEstimates.get(modelId(model)) ?? null })),
    [rankings, pricing.costEstimates],
  );

  const handleCompare = (): void => {
    navigate(pricingMode ? PATHS.priceCompare : PATHS.compare);
  };

  const renderAaDetail = (model: ArtificialAnalysisModel) => <AaDetail model={model} showBenchmarks={false} />;
  const renderPricingDetail = (row: PricingRow) => <AaDetail model={row.model} showBenchmarks={false} />;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <SegmentedGroup className="flex-wrap" role="radiogroup" aria-label={t("viewMode")} onKeyDown={onViewKeydown}>
          {viewItems.map((item) => (
            <TabButton
              key={item.id}
              role="radio"
              id={`view-mode-${item.id}`}
              active={viewMode === item.id}
              tabIndex={viewTabIndex(item.id)}
              onClick={() => setViewMode(item.id)}
            >
              {item.label}
            </TabButton>
          ))}
        </SegmentedGroup>
      </div>

      {pricingMode && <p className="ui-meta">{t("pricingDisclaimer")}</p>}
      <CompareChipBar
        models={comparedModels}
        showCompare
        onRemove={store.removeCompareModel}
        onClear={store.clearCompare}
        onCompare={handleCompare}
      />
      {pricingMode ? (
        <SearchableDataTable
          data={pricingRows}
          columns={pricingColumns}
          captionKey="pricing"
          getRowId={getPricingRowId}
          getRowName={getPricingRowName}
          getSearchFields={getPricingSearchFields}
          renderExpandedRow={renderPricingDetail}
        />
      ) : (
        <SearchableDataTable
          data={rankings}
          columns={rankingColumns}
          captionKey="modelRankings"
          getRowId={getAARowId}
          getRowName={getAARowName}
          getSearchFields={SEARCH_FIELDS.aa}
          renderExpandedRow={renderAaDetail}
        />
      )}
    </div>
  );
}
