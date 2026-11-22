import { useCallback } from "react";
import type { TranslationKey } from "@/shared/i18n";
import type { CostFieldId, CostFieldValues } from "@/shared/scenario";
import { usePricingMaps } from "@/client/hooks/use-pricing-maps";
import { useCostStore } from "@/client/stores";
import type { ArtificialAnalysisModel } from "@/shared/types";

export const COST_FIELDS = [
  { id: "dailyInput", labelKey: "dailyPromptTokens", unit: "M" },
  { id: "dailyOutput", labelKey: "dailyCompletionTokens", unit: "M" },
  { id: "dailyReasoning", labelKey: "dailyReasoningTokens", unit: "M" },
  { id: "cacheHitRate", labelKey: "cacheHitRate", unit: "%" },
  { id: "cacheWriteRate", labelKey: "cacheWriteRate", unit: "%" },
  { id: "daysPerMonth", labelKey: "daysPerMonth", unit: undefined },
] as const satisfies readonly { id: CostFieldId; labelKey: TranslationKey; unit?: string }[];

export type { CostFieldId };

export interface CostInputState {
  values: CostFieldValues;
  setField: (id: CostFieldId, v: string) => void;
}

export function useCostEstimates(models: ArtificialAnalysisModel[]) {
  const values = useCostStore((state) => state.values);
  const setField = useCallback((id: CostFieldId, v: string): void => {
    useCostStore.getState().setField(id, v);
  }, []);

  const { costEstimates } = usePricingMaps(models, values);

  return { values, setField, costEstimates };
}

export { isCostFieldInput } from "@/shared/scenario";
