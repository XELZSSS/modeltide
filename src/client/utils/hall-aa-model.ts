import type { ArtificialAnalysisModel, HallucinationRankingEntry } from "@/shared/types";

export function findAaModelForHallEntry(
  models: readonly ArtificialAnalysisModel[],
  entry: HallucinationRankingEntry,
): ArtificialAnalysisModel | undefined {
  return models.find((model) => model.id === entry.id) ?? models.find((model) => model.slug === entry.slug);
}
