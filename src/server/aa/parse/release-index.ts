import { findLongestData } from "@/server/formats/rsc-data";
import { parseRscPayloads } from "@/server/formats/rsc-parser";
import { isRecord, text } from "@/server/formats/scalars";
import type { AaReleaseRow } from "../wire";
import { AA_FLIGHT_MARKERS } from "../markers";

const AA_RELEASE_MARKER = "releases";

/** The row arrays among one needle scan's slices, and nothing else: a slice the scan could not parse arrives as something other than an array. */
export interface ReleaseInfo {
  name: string;
  releaseDate: string;
  creatorName: string;
}

function releaseInfo(raw: unknown): { slug: string; info: ReleaseInfo } | null {
  if (!isRecord(raw)) return null;
  const row: AaReleaseRow = raw;
  if (row.deprecated === true) return null;
  const slug = text(row.slug);
  const name = text(row.name);
  const releaseDate = text(row.releaseDate);
  const creator = isRecord(row.creator) ? row.creator : undefined;
  const creatorName = creator ? text(creator.name) : "";
  if (!slug || !name || !releaseDate || !creatorName) return null;
  return {
    slug,
    info: { name, releaseDate, creatorName },
  };
}

export function collectReleasesFromSlices(slices: readonly unknown[]): Map<string, ReleaseInfo> {
  const releases = new Map<string, ReleaseInfo>();
  for (const rows of slices) {
    if (!Array.isArray(rows)) continue;
    for (const raw of rows) {
      const entry = releaseInfo(raw);
      if (!entry || releases.has(entry.slug)) continue;
      releases.set(entry.slug, entry.info);
    }
  }
  return releases;
}

export interface ReleaseIndexScan {
  releases: Map<string, ReleaseInfo>;
  modelArrays: unknown[];
}

export function scanReleaseIndex(html: string): ReleaseIndexScan {
  const scanned = parseRscPayloads<unknown[]>(html, [AA_RELEASE_MARKER, AA_FLIGHT_MARKERS.models], (tree, marker) =>
    findLongestData(tree, marker),
  );
  if (!scanned.ok) return { releases: new Map(), modelArrays: [] };
  return {
    releases: collectReleasesFromSlices([scanned.data[0]]),
    modelArrays: [scanned.data[1]],
  };
}
