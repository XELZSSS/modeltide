import { useMemo } from "react";
import { formatRatio, formatScore } from "@/shared/utils";
import type { ArtificialAnalysisModel, HallucinationRankingEntry } from "@/shared/types";
import { modelId } from "@/shared/utils/models";
import { useRankedColumns } from "@/client/hooks/use-rank-extras";
import RankedTableView from "@/client/components/table/ranked-table-view";
import {
  modelNameCol,
  monoCol,
  type DataTableColumn,
  type NameCellExtras,
} from "@/client/components/table/table-columns.ts";
import { SEARCH_FIELDS } from "@/client/search/search-fields";
import ModelDetailContent from "@/client/pages/model/aa-detail";
import { useTranslation } from "@/client/i18n";
import type { TFunction } from "@/shared/i18n";

function buildHallColumns(
  t: TFunction,
  extras: NameCellExtras<HallucinationRankingEntry>,
): DataTableColumn<HallucinationRankingEntry>[] {
  return [
    modelNameCol(t("model"), (item) => item.model, extras),
    monoCol("hallucinationRate", t("hallucinationRate"), (item) => formatRatio(item.hallucinationRate, t), {
      emphasis: "strong",
    }),
    monoCol("accuracy", t("accuracy"), (item) => formatRatio(item.accuracy, t)),
    monoCol("attemptRate", t("attemptRate"), (item) => formatRatio(item.attemptRate, t)),
    monoCol("omniscienceIndex", t("omniscienceIndex"), (item) => formatScore(item.omniscienceIndex, t)),
  ];
}

const getHallRowId = (entry: HallucinationRankingEntry): string => modelId(entry);

interface HallucinationViewProps {
  rankings: HallucinationRankingEntry[];
  models: ArtificialAnalysisModel[];
}

export default function HallucinationView({ rankings, models }: HallucinationViewProps) {
  const { t } = useTranslation();
  const buildColumns = useRankedColumns(rankings, getHallRowId, "hall", buildHallColumns);

  const renderDetail = useMemo(
    () => (entry: HallucinationRankingEntry) => {
      const model =
        models.find((candidate) => candidate.id === entry.id) ??
        models.find((candidate) => candidate.slug === entry.slug);
      if (!model) return <p className="ui-caption">{t("notAvailable")}</p>;
      return <ModelDetailContent model={model} showBenchmarks={false} />;
    },
    [models, t],
  );

  return (
    <RankedTableView
      rows={rankings}
      captionKey="hallucinationRankings"
      getRowId={getHallRowId}
      getSearchFields={SEARCH_FIELDS.hall}
      buildBodyColumns={buildColumns}
      renderExpandedRow={renderDetail}
    />
  );
}
