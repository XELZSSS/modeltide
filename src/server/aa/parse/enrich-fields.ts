import { modelsBenchmarkWireNames, omniscienceBenchmarkWireNames } from "./benchmark-fields";
import { isRecord, numCoerceNonNegative, str } from "@/server/formats/scalars";
import { copyField, MODALITY_WIRE_NAMES, OMNISCIENCE_MODALITY_WIRE_NAMES, type AaRow } from "../wire";

const ENRICH_BASE_FIELDS: readonly (keyof AaRow)[] = [
  "id",
  "slug",
  "name",
  "shortName",
  "intelligenceIndex",
  "isReasoning",
  "analystAgent",
  "releaseDate",
  "isOpenWeights",
  "parameters",
  "sizeClass",
  "price1mInputTokens",
  "price1mOutputTokens",
  "cacheHitPrice",
  "creator",
];

export const MODELS_PATH_FIELDS: readonly (keyof AaRow)[] = [
  ...ENRICH_BASE_FIELDS,
  "intelligenceIndexCostPerTask",
  "evaluations",
  "omniscienceHallucinationRate",
  ...modelsBenchmarkWireNames,
  ...MODALITY_WIRE_NAMES,
];

export const OMNISCIENCE_PATH_FIELDS: readonly (keyof AaRow)[] = [
  ...ENRICH_BASE_FIELDS,
  "outputSpeed",
  "cacheWritePrice",
  "omniscienceBreakdown",
  ...omniscienceBenchmarkWireNames,
  ...OMNISCIENCE_MODALITY_WIRE_NAMES,
];

export function projectFields(fields: readonly (keyof AaRow)[]): (m: AaRow) => AaRow {
  return (m) => {
    const row: AaRow = {};
    for (const field of fields) copyField(m, row, field);
    return row;
  };
}

// The /models payload nests per-evaluation costs under intelligenceIndexCostPerTask.evaluations.
// Flatten to a top-level row field so the merge/compact steps see plain data.
export function extractEvaluations(m: AaRow): AaRow {
  const container = m.intelligenceIndexCostPerTask;
  if (!isRecord(container) || !Array.isArray(container.evaluations)) return m;
  const evaluations: { slug: string; weightedCostPerTask: number }[] = [];
  for (const entry of container.evaluations) {
    if (!isRecord(entry)) continue;
    const slug = str(entry.slug);
    const cost = numCoerceNonNegative(entry.weightedCostPerTask);
    if (!slug || cost == null) continue;
    evaluations.push({ slug, weightedCostPerTask: cost });
  }
  delete m.intelligenceIndexCostPerTask;
  m.evaluations = evaluations;
  return m;
}
