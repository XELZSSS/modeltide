import { modelsBenchmarkWireNames, omniscienceBenchmarkWireNames } from "./benchmark-fields";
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
