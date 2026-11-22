import { byNumberDesc } from "@/server/formats/parse";
import { isValidModelIdentity } from "@/server/formats/content-guards";
import { INDEX_FIELDS } from "@/server/formats/meta-fields";
import { normalizedModelKey } from "@/server/openrouter/lookup";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { OrMetaEntry } from "@/server/openrouter/wire";
import { compact } from "./model-compact";
import { mergeBySlug } from "./model-merge";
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

const TRAILING_VERSION_DIGITS_RE = /\d{4,8}$/;

function matchMeta(m: ArtificialAnalysisModel, meta: Record<string, OrMetaEntry>): OrMetaEntry | undefined {
  const keys: string[] = [];
  for (const value of [m.slug, m.name, m.short_name]) {
    if (value == null) continue;
    const key = normalizedModelKey(value);
    if (key !== "") keys.push(key);
  }
  let looseHit: OrMetaEntry | undefined;
  for (const key of keys) {
    const entry = meta[key];
    if (!entry) continue;
    if (INDEX_FIELDS.some((field) => entry[field.meta] != null)) return entry;
    looseHit ??= entry;
  }
  if (looseHit) return looseHit;
  for (const key of keys) {
    const stripped = key.replace(TRAILING_VERSION_DIGITS_RE, "");
    if (!stripped || stripped === key) continue;
    const entry = meta[stripped];
    if (entry) return entry;
  }
  return undefined;
}

export function backfillFromMeta(models: ArtificialAnalysisModel[], meta: Record<string, OrMetaEntry>): number {
  let filled = 0;
  for (const m of models) {
    const entry = matchMeta(m, meta);
    if (!entry) continue;
    for (const field of INDEX_FIELDS) {
      const value = entry[field.meta];
      if (value == null || m[field.model] != null) continue;
      m[field.model] = value;
      filled++;
    }
  }
  return filled;
}
