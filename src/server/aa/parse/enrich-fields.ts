import { modelsBenchmarkWireNames } from "./benchmark-fields";
import { isRecord, numCoerceNonNegative, str } from "@/server/formats/scalars";
import {
  copyField,
  MODALITY_WIRE_NAMES,
  OMNISCIENCE_MODALITY_WIRE_NAMES,
  type AaOmniscienceBreakdown,
  type AaRow,
} from "../wire";

const ENRICH_BASE_FIELDS: readonly (keyof AaRow)[] = [
  "id",
  "slug",
  "name",
  "shortName",
  "intelligenceIndex",
  "isReasoning",
  "releaseDate",
  "isOpenWeights",
  "parameters",
  "sizeClass",
  "creator",
  "release",
];

export const MODELS_PATH_FIELDS: readonly (keyof AaRow)[] = [
  ...ENRICH_BASE_FIELDS,
  "analystAgent",
  "price1mInputTokens",
  "price1mOutputTokens",
  "cacheHitPrice",
  "intelligenceIndexCostPerTask",
  "evaluations",
  "omniscienceHallucinationRate",
  ...modelsBenchmarkWireNames,
  ...MODALITY_WIRE_NAMES,
];

// The omniscience page no longer carries pricing, speed or per-benchmark scores; its rows
// are identity fields plus the flattened breakdown totals (accuracy/attemptRate/
// hallucinationRate at the top level, folded into omniscienceBreakdown by
// extractOmniscienceBreakdown below).
export const OMNISCIENCE_PATH_FIELDS: readonly (keyof AaRow)[] = [
  ...ENRICH_BASE_FIELDS,
  "accuracy",
  "attemptRate",
  "hallucinationRate",
  "omniscienceBreakdown",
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
export function extractOmniscienceBreakdown(m: AaRow): AaRow {
  if (m.accuracy === undefined && m.attemptRate === undefined && m.hallucinationRate === undefined) return m;
  const breakdown: AaOmniscienceBreakdown = {};
  if (m.accuracy !== undefined) breakdown.accuracy = m.accuracy;
  if (m.attemptRate !== undefined) breakdown.attemptRate = m.attemptRate;
  if (m.hallucinationRate !== undefined) breakdown.hallucinationRate = m.hallucinationRate;
  m.omniscienceBreakdown = breakdown;
  return m;
}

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
