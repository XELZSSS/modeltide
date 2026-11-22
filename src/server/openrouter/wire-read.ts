import { isRecord, obj } from "@/server/formats/scalars";
import { isValidOpenRouterDirectoryRow } from "@/server/formats/content-guards";
import type { OrAaBenchmarksBlock, OrDirectoryRow, OrPriceableRow, OrRankingRow } from "./wire";

export function isOrRankingRow(value: unknown): value is OrRankingRow {
  return isRecord(value) && typeof value.model_permaslug === "string";
}

export function isOrDirectoryRow(value: unknown): value is OrDirectoryRow & OrPriceableRow {
  return isValidOpenRouterDirectoryRow(value);
}

export function aaBenchmarksOf(row: OrDirectoryRow): OrAaBenchmarksBlock | undefined {
  const benchmarks = obj(row.benchmarks);
  const block = obj(benchmarks?.artificial_analysis);
  return block as OrAaBenchmarksBlock | undefined;
}
