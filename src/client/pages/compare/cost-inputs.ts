import { useCallback } from "react";
import type { TranslationKey } from "@/shared/i18n";
import type { CostFieldId, CostFieldValues } from "@/shared/scenario";
import { usePricingMaps } from "@/client/hooks/use-pricing-maps";
import { useCostStore } from "@/client/stores";
import type { ArtificialAnalysisModel } from "@/shared/types";

export interface CostFieldOptionDef {
  value: string;
  labelKey: TranslationKey;
}

export interface CostFieldDefShape {
  id: CostFieldId;
  labelKey: TranslationKey;
  unit?: string;
  options?: readonly CostFieldOptionDef[];
}

export const COST_FIELDS: readonly CostFieldDefShape[] = [
  { id: "dailyInput", labelKey: "dailyPromptTokens", unit: "M" },
  { id: "dailyOutput", labelKey: "dailyCompletionTokens", unit: "M" },
  { id: "dailyReasoning", labelKey: "dailyReasoningTokens", unit: "M" },
  { id: "avgPrompt", labelKey: "avgPromptTokens", unit: "K" },
  {
    id: "cacheRetention",
    labelKey: "cacheRetention",
    options: [
      { value: "short", labelKey: "cacheRetentionShort" },
      { value: "long", labelKey: "cacheRetentionLong" },
    ],
  },
  { id: "cacheHitRate", labelKey: "cacheHitRate", unit: "%" },
  { id: "cacheWriteRate", labelKey: "cacheWriteRate", unit: "%" },
  {
    id: "peakMode",
    labelKey: "peakMode",
    options: [
      { value: "peak", labelKey: "peakModePeak" },
      { value: "offpeak", labelKey: "peakModeOffpeak" },
      { value: "auto", labelKey: "peakModeAuto" },
    ],
  },
  {
    id: "batchMode",
    labelKey: "batchMode",
    options: [
      { value: "standard", labelKey: "batchModeStandard" },
      { value: "batch", labelKey: "batchModeBatch" },
    ],
  },
  { id: "daysPerMonth", labelKey: "daysPerMonth", unit: undefined },
];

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
