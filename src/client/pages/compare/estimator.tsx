import { useMemo } from "react";
import { approxEq } from "@/shared/utils";
import { modelDisplayName, modelId } from "@/shared/utils/models";
import { formatDollar } from "@/shared/utils";
import { cn } from "@/client/utils/cn";
import type { ArtificialAnalysisModel } from "@/shared/types";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import Dot from "@/client/components/ui/dot";
import { useTranslation } from "@/client/i18n";
import { seriesColor, useChartTheme } from "@/client/components/charts/theme";
import { useCostEstimates } from "./cost-inputs";
import CostForm from "./cost-form";
import { WinnerMark } from "./winner-marks";
import { modelKeyOf } from "@/client/utils/compare-logic";

interface EstimatorProps {
  models: ArtificialAnalysisModel[];
}

export default function Estimator({ models }: EstimatorProps) {
  const { t } = useTranslation();
  const theme = useChartTheme();

  const creators = useMemo(
    () =>
      new Set(
        models
          .map((model) => model.model_creators?.name?.trim().toLowerCase())
          .filter((name): name is string => name != null && name !== ""),
      ),
    [models],
  );
  const costState = useCostEstimates(models);
  const costEstimates = costState.costEstimates;

  const monthlyOf = (model: ArtificialAnalysisModel): number | null =>
    costEstimates.get(modelId(model))?.monthlyCost ?? null;

  const costSummary = useMemo(() => {
    let best: number | null = null;
    let total = 0;
    let count = 0;
    for (const estimate of costEstimates.values()) {
      const monthly = estimate.monthlyCost;
      if (monthly == null) continue;
      if (best == null || monthly < best) best = monthly;
      total += monthly;
      count += 1;
    }
    return { best, avg: count === 0 ? null : total / count };
  }, [costEstimates]);

  const isBestCost = (model: ArtificialAnalysisModel): boolean => {
    const cost = monthlyOf(model);
    return cost != null && costSummary.best != null && approxEq(cost, costSummary.best);
  };

  return (
    <Card>
      <CardContent compact>
        <CardHeader title={t("estimatedMonthlyCost")} />
        <div className="flex flex-col gap-3">
          <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
            <CostForm state={costState} avgCost={costSummary.avg} creators={creators} />
          </div>
          <div className="flex flex-col gap-1.5">
            {models.map((model, index) => {
              const monthly = monthlyOf(model);
              const best = isBestCost(model);
              return (
                <div key={modelKeyOf(model, index)} className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2 ui-body" title={modelDisplayName(model)}>
                    <Dot size="sm" color={seriesColor(theme, index)} />
                    <span className="min-w-0 break-words md:truncate">{modelDisplayName(model)}</span>
                  </span>
                  {monthly != null ? (
                    <span className={cn("ui-mono-value", best && "font-semibold text-success")}>
                      {formatDollar(monthly, t)}
                      {best && <WinnerMark />}
                    </span>
                  ) : (
                    <span className="ui-mono-value text-text-tertiary">{t("notAvailable")}</span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
