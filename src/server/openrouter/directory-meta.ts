import { numCoerce } from "@/server/formats/scalars";
import { isoDatePrefix } from "@/server/formats/dates";
import { fillModelKeys } from "./lookup";
import { aaBenchmarksOf, type OrDirectoryRow, type OrMetaEntry } from "./wire";
import { INDEX_FIELDS } from "@/server/formats/meta-fields";

function mergeMetaRecord(target: OrMetaEntry, patch: OrMetaEntry): OrMetaEntry {
  const merged: OrMetaEntry = {};
  for (const field of INDEX_FIELDS) merged[field.meta] = target[field.meta] ?? patch[field.meta];
  merged.expiresAt = target.expiresAt ?? patch.expiresAt;
  merged.contextWindow = target.contextWindow ?? patch.contextWindow;
  return merged;
}

export function recordMeta(meta: Record<string, OrMetaEntry>, raw: OrDirectoryRow, keys: Set<string>): void {
  const aaBenchmarks = aaBenchmarksOf(raw);
  const metaEntry: OrMetaEntry = {};
  for (const field of INDEX_FIELDS) {
    const value = numCoerce(aaBenchmarks?.[field.model]);
    if (value != null) metaEntry[field.meta] = value;
  }
  const expiresAt = isoDatePrefix(raw.expiration_date);
  if (expiresAt != null) metaEntry.expiresAt = expiresAt;
  const contextWindow = numCoerce(raw.context_length);
  if (contextWindow != null && contextWindow > 0) metaEntry.contextWindow = contextWindow;
  if (Object.keys(metaEntry).length === 0) return;

  fillModelKeys(keys, [raw.name, raw.id, raw.canonical_slug]);
  for (const key of keys) {
    const cur = meta[key];
    meta[key] = cur ? mergeMetaRecord(cur, metaEntry) : metaEntry;
  }
}
