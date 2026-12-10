import { isRecord, numCoerce, str, text } from "@/server/formats/scalars";
import { droppedWarning, mapRows, parseFail, parseOk, type ParseResult } from "@/server/formats/parse";
import { extractNeedleJsonArrays, type NeedleScanStats } from "@/server/formats/rsc-scan";
import { collectReleasesFromSlices, type ReleaseInfo } from "./release-index";
import { benchmarkWireName, LEADERBOARD_BENCHMARK_KEYS, LEADERBOARD_SCORE_KEYS } from "./benchmark-fields";

import { findLongestData } from "@/server/formats/rsc-data";
import { parseRscPayload } from "@/server/formats/rsc-parser";
import type { BenchmarkKey } from "@/shared/config";
import { AA_FLIGHT_MARKERS } from "../markers";
import {
  AA_SCORE_FIELDS,
  isLeaderboardRow,
  scoresOf,
  setField,
  type AaLeaderboardRow,
  type AaModelRelease,
  type AaRow,
  type LeaderboardScores,
} from "../wire";

const AA_RELEASE_MARKER = "releases";

function hallucinationRate(nonHallucination: unknown): number | null {
  const value = numCoerce(nonHallucination);
  return value == null ? null : 1 - value;
}

function benchmarkValue(row: AaLeaderboardRow, scores: LeaderboardScores | undefined, key: BenchmarkKey): unknown {
  const scoreKey = LEADERBOARD_SCORE_KEYS[key];
  return scoreKey === undefined ? row.omniscience : scores?.[scoreKey];
}

function addBenchmarkValues(
  into: AaRow,
  row: AaLeaderboardRow,
  scores: LeaderboardScores | undefined,
  seenKeys: Set<BenchmarkKey>,
): void {
  for (const key of LEADERBOARD_BENCHMARK_KEYS) {
    const value = benchmarkValue(row, scores, key);
    if (value === undefined) continue;
    seenKeys.add(key);
    setField(into, benchmarkWireName(key), value);
  }
}

function normalizeRow(
  row: AaLeaderboardRow,
  releases: Map<string, ReleaseInfo>,
  seenKeys: Set<BenchmarkKey>,
): AaRow | null {
  const release = isRecord(row.release) ? (row.release as AaModelRelease) : undefined;
  const slug = text(row.id);
  const name = text(row.name);
  if (!slug || !name || row.deprecated === true) return null;
  const releaseSlug = text(release?.slug);
  const releaseInfo = releaseSlug ? releases.get(releaseSlug) : undefined;
  const scores = scoresOf<LeaderboardScores>(row);
  const normalized: AaRow = {
    slug,
    name,
    pageSlug: releaseSlug,
    isReasoning: row.isReasoning,
    isOpenWeights: row.isOpenWeights,
    creator: { name: str(row.modelCreatorName), color: str(row.modelCreatorColor), logo: str(row.modelCreatorLogo) },
    priceClass: row.priceClass,
    intelligenceIndex: row.intelligenceIndex,
    analystAgent: scores?.[AA_SCORE_FIELDS.analystAgent],
    omniscience: row.omniscience,
    omniscienceBreakdown: {
      accuracy: scores?.[AA_SCORE_FIELDS.omniscienceAccuracy],
      hallucinationRate: hallucinationRate(scores?.[AA_SCORE_FIELDS.omniscienceNonHallucination]),
    },
    price1mInputTokens: row.price1mInputTokens,
    price1mOutputTokens: row.price1mOutputTokens,
    cacheHitPrice: row.cacheHitPrice,
    cacheWritePrice: row.cacheWritePrice,
    outputSpeed: row.outputSpeed,
    timeToFirstToken: row.timeToFirstToken,
    timeToFirstAnswerToken: row.timeToFirstAnswerToken,
    costPerTaskUsd: row.intelligenceIndexCostPerTask,
    timePerTaskS: row.intelligenceIndexTimePerTask,
    contextWindowTokens: row.contextWindowTokens,
  };
  const shortName = text(row.shortName);
  if (shortName) normalized.shortName = shortName;
  if (row.parameters !== undefined) normalized.parameters = row.parameters;
  if (releaseInfo) normalized.releaseDate = releaseInfo.releaseDate;
  addBenchmarkValues(normalized, row, scores, seenKeys);
  return normalized;
}

export function parseLeaderboardModels(html: unknown): ParseResult<AaRow[]> {
  if (typeof html !== "string" || !html) return parseFail("AA leaderboard page is not a string");
  const releaseStats: NeedleScanStats = { unparsableSlices: 0 };
  const scanOpts = { prefixChars: 64, smallSuffixChars: 256 * 1024, maxSuffixChars: 8_000_000 };
  const slices = extractNeedleJsonArrays(html, `"${AA_RELEASE_MARKER}"`, scanOpts, releaseStats);
  const releases = collectReleasesFromSlices(slices);
  const seenKeys = new Set<BenchmarkKey>();
  const prop = parseRscPayload<unknown[]>(html, AA_FLIGHT_MARKERS.models, (tree) =>
    findLongestData(tree, AA_FLIGHT_MARKERS.models, (row) => isRecord(row) && isLeaderboardRow(row)),
  );
  if (!prop.ok) return parseFail(prop.error);
  const { rows: kept, dropped } = mapRows(prop.data, (raw) => normalizeRow(raw, releases, seenKeys));
  if (kept.length === 0) return parseFail("AA leaderboard page yielded no usable model rows");
  const missing = LEADERBOARD_BENCHMARK_KEYS.filter((key) => !seenKeys.has(key));
  const warnings: string[] = [];
  if (dropped > 0)
    warnings.push(droppedWarning(dropped, "unusable leaderboard rows (deprecated or without an identity)"));
  if (missing.length > 0)
    warnings.push(`Leaderboard omitted ${missing.length} benchmark wire name(s): ${missing.join(", ")}`);
  if (releaseStats.unparsableSlices > 0)
    warnings.push(`Leaderboard had ${releaseStats.unparsableSlices} unparsable JSON slice(s)`);
  return parseOk(kept, warnings);
}
