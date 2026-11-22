import { useMemo } from "react";
import { estimateCost, type CostEstimate } from "@/shared/utils/cost";
import { modelId } from "@/shared/utils/models";
import { resolveEffectivePricing, type EffectivePricing } from "@/shared/utils/pricing";
import { parseCostFields, type CostFieldValues } from "@/shared/scenario";
import type { ArtificialAnalysisModel } from "@/shared/types/catalog";

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

export function usePricingMaps(
  models: Getter<ArtificialAnalysisModel[]>,
  values: Getter<CostFieldValues>,
): { costEstimates: Map<string, CostEstimate>; effectivePricing: Map<string, EffectivePricing> } {
  const rows = valueOf(models);
  const fieldValues = valueOf(values);
  const scenario = useMemo(() => parseCostFields(fieldValues), [fieldValues]);
  const maps = useMemo(() => {
    const estimates = new Map<string, CostEstimate>();
    const effective = new Map<string, EffectivePricing>();
    for (const model of rows) {
      const key = modelId(model);
      if (!key) continue;
      effective.set(key, resolveEffectivePricing(model.pricing));
      const estimate = estimateCost(model.pricing, scenario);
      if (estimate) estimates.set(key, estimate);
    }
    return { estimates, effective };
  }, [rows, scenario]);
  return { costEstimates: maps.estimates, effectivePricing: maps.effective };
}
