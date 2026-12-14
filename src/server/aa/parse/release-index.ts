import { isRecord, text } from "@/server/formats/scalars";
import type { AaRow } from "../wire";

export interface ReleaseInfo {
  name: string;
  releaseDate: string;
  creatorName: string;
}

// AA removed the embedded `releases` index from the leaderboard page (its releaseDate and
// creator.name went with it; per-model `release` is now only { slug, name }). The same facts
// survive on enrich rows (/models and /omniscience initialModels carry release, releaseDate
// and creator.name), so the release index is rebuilt from enrich rows.
export function collectReleaseIndex(rows: readonly AaRow[]): Map<string, ReleaseInfo> {
  const releases = new Map<string, ReleaseInfo>();
  for (const row of rows) {
    const release = isRecord(row.release) ? row.release : undefined;
    const slug = text(release?.slug);
    const releaseDate = text(row.releaseDate);
    const creator = isRecord(row.creator) ? row.creator : undefined;
    const creatorName = creator ? text(creator.name) : "";
    if (!slug || !releaseDate || !creatorName || releases.has(slug)) continue;
    releases.set(slug, { name: text(release?.name), releaseDate, creatorName });
  }
  return releases;
}
