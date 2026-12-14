import { isRecord, text } from "@/server/formats/scalars";
import { isUnsuitableContent } from "@/server/formats/content-guards";
import { mapRows, parseFail, parseOk, type ParseResult } from "@/server/formats/parse";
import { MAX_SCAN_CHARS } from "@/server/formats/limits";
import { findLongestData } from "@/server/formats/rsc-data";
import { parseRscPayload } from "@/server/formats/rsc-parser";
import { AA_FLIGHT_MARKERS } from "../markers";
import type { AaChangelogRow, AaModelRelease, ChangelogModel } from "../wire";
import type { ReleaseInfo } from "./release-index";

const CHANGELOG_FIELD_MAX = 500;

function isUsableField(value: string): boolean {
  return value.length <= CHANGELOG_FIELD_MAX && !isUnsuitableContent(value);
}

function collectModelsFrom(
  rows: readonly unknown[],
  releases: Map<string, ReleaseInfo>,
): { models: ChangelogModel[]; skipped: number } {
  const { rows: models, dropped } = mapRows(rows, (raw) => {
    const entry: AaChangelogRow = raw;
    const release = isRecord(entry.release) ? (entry.release as AaModelRelease) : undefined;
    const slug = text(entry.id);
    const name = text(entry.name);
    const releaseSlug = text(release?.slug);
    const releaseInfo = releaseSlug ? releases.get(releaseSlug) : undefined;
    if (!releaseInfo || entry.deprecated === true) return null;
    if (!isUsableField(slug) || !isUsableField(name) || !isUsableField(releaseInfo.name)) return null;
    return {
      slug,
      name,
      releaseSlug,
      releaseName: releaseInfo.name,
      releaseDate: releaseInfo.releaseDate,
      creatorName: releaseInfo.creatorName,
    };
  });
  return { models, skipped: dropped };
}

function collectModels(
  modelArrays: readonly unknown[],
  releases: Map<string, ReleaseInfo>,
): { models: ChangelogModel[]; skipped: number; sources: Set<number> } {
  let best: ChangelogModel[] = [];
  let skipped = 0;
  const sources = new Set<number>();
  for (const rows of modelArrays) {
    if (!Array.isArray(rows)) continue;
    const { models, skipped: dropped } = collectModelsFrom(rows, releases);
    if (models.length === 0) continue;
    sources.add(models.length);
    if (models.length > best.length) {
      best = models;
      skipped = dropped;
    }
  }
  return { models: best, skipped, sources };
}

export function parseChangelogModels(html: unknown, releases: Map<string, ReleaseInfo>): ParseResult<ChangelogModel[]> {
  if (typeof html !== "string" || !html) return parseFail("AA leaderboard body is not a string");
  if (html.length > MAX_SCAN_CHARS) return parseFail(`AA leaderboard body too large (${html.length} chars)`);
  const prop = parseRscPayload<unknown[]>(html, AA_FLIGHT_MARKERS.models, (tree) =>
    findLongestData(tree, AA_FLIGHT_MARKERS.models),
  );
  if (!prop.ok) return parseFail(prop.error);
  const { models, skipped, sources } = collectModels([prop.data], releases);
  if (models.length === 0) return parseFail("AA leaderboard body yielded no changelog rows");
  const warnings: string[] = [];
  if (skipped > 0) warnings.push(`Skipped ${skipped} changelog rows without a usable release`);
  if (sources.size > 1) {
    const sizes = [...sources].join(", ");
    warnings.push(`Changelog rows came from ${sources.size} model arrays (${sizes}), longest wins`);
  }
  return parseOk(models, warnings);
}
