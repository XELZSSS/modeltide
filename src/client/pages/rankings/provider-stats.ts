import { computed, toValue, type MaybeRefOrGetter } from "vue";
import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { computeProviderStats, type ProviderStats } from "@/shared/utils/models";

export function useProviderStats(models: MaybeRefOrGetter<ArtificialAnalysisModel[]>, t: TFunction) {
  return computed<ProviderStats[]>(() => computeProviderStats(toValue(models), t("unknown")));
}
