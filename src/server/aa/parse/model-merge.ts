import { str } from "@/server/formats/scalars";
import { setField, type AaRow } from "../wire";
import { omniscienceBreakdownOf, overlayBreakdown } from "../wire-read";

function catalogSlug(row: AaRow): string | null {
  const slug = str(row.slug);
  if (!slug.trim() || !str(row.name).trim()) return null;
  return slug;
}

function mergeEntry(cur: AaRow, patch: AaRow): void {
  const prevBreakdown = omniscienceBreakdownOf(cur);
  const patchBreakdown = omniscienceBreakdownOf(patch);
  for (const [key, value] of Object.entries(patch)) {
    if (value === null || value === undefined || value === "") continue;
    setField(cur, key, value);
  }
  if (prevBreakdown && patch.omniscienceBreakdown) {
    const next = { ...prevBreakdown };
    overlayBreakdown(next, patchBreakdown ?? {});
    cur.omniscienceBreakdown = next;
  }
}

export function mergeBySlug(catalog: readonly AaRow[], ...enrich: readonly (readonly AaRow[])[]): AaRow[] {
  const bySlug = new Map<string, AaRow>();
  for (const raw of catalog) {
    const slug = catalogSlug(raw);
    if (slug === null) continue;
    if (!bySlug.has(slug)) bySlug.set(slug, raw);
  }
  const patches = new Map<string, AaRow[]>();
  for (const group of enrich) {
    for (const raw of group) {
      const slug = str(raw.slug);
      if (!slug || !bySlug.has(slug)) continue;
      const bucket = patches.get(slug);
      if (bucket) bucket.push(raw);
      else patches.set(slug, [raw]);
    }
  }
  const merged: AaRow[] = [];
  for (const [slug, row] of bySlug) {
    const applying = patches.get(slug);
    if (applying === undefined) {
      merged.push(row);
      continue;
    }
    const copy = { ...row };
    for (const patch of applying) mergeEntry(copy, patch);
    merged.push(copy);
  }
  return merged;
}
