import type { TFunction } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { computeProviderStats, type ProviderStats } from "@/shared/utils/models";

export function providerStatsOf(models: ArtificialAnalysisModel[], t: TFunction): ProviderStats[] {
  return computeProviderStats(models, t("unknown"));
}
