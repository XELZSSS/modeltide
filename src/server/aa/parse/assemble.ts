import { byNumberDesc } from "@/server/formats/ordering";
import { isValidModelIdentity } from "@/server/formats/content-guards";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { OrMetaEntry } from "@/server/openrouter/wire";
import { compact } from "./model-compact";
import { mergeBySlug } from "./model-merge";
import { backfillFromMeta } from "./meta-backfill";
import type { AaRow } from "../wire";

const MAX_RATIO_WARNINGS = 8;

interface AssembleInput {
  indexModels: readonly AaRow[];
  modelsEnrich: readonly AaRow[];
  omniscienceEnrich: readonly AaRow[];
  meta: Record<string, OrMetaEntry> | null;
}

interface AssembledModels {
  models: ArtificialAnalysisModel[];
  outOfRatio: string[];
  backfilled: number;
}

export function assembleModels({ indexModels, modelsEnrich, omniscienceEnrich, meta }: AssembleInput): AssembledModels {
  const outOfRatio = new Set<string>();
  const warnRatio = (field: string, value: number): void => {
    if (outOfRatio.size < MAX_RATIO_WARNINGS) outOfRatio.add(`${field}=${value}`);
  };
  const merged = mergeBySlug(indexModels, modelsEnrich, omniscienceEnrich)
    .map((row) => compact(row, warnRatio))
    .filter((m) => isValidModelIdentity(m.id, m.slug, m.name));
  const backfilled = backfillFromMeta(merged, meta ?? {});
  const models = merged.sort(byNumberDesc((m) => m.intelligence_index));
  return { models, outOfRatio: [...outOfRatio], backfilled };
}
