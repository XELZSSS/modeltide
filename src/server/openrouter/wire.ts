import { isValidOpenRouterDirectoryRow } from "@/server/formats/content-guards";
import { isRecord, obj } from "@/server/formats/scalars";
export const OR_DYNAMIC_PRICING = -1;

export interface OrRankingRow {
  date: string;
  model_permaslug: string;
  variant?: string;
  variant_permaslug?: string;
  total_completion_tokens: number;
  total_prompt_tokens: number;
  count: number;
  change: number | null;
  rankingMetricValue?: number;
}

interface OrPricingBlock {
  prompt?: string | number | null;
  completion?: string | number | null;
  input_cache_read?: string | number | null;
  input_cache_write?: string | number | null;
  input_cache_write_1h?: string | number | null;
}

interface OrAaBenchmarksBlock {
  intelligence_index?: unknown;
}

export interface OrDirectoryRow {
  id?: unknown;
  canonical_slug?: unknown;
  name?: unknown;
  benchmarks?: unknown;
  pricing?: unknown;
  expiration_date?: unknown;
  context_length?: unknown;
}

interface OrPriceableRow {
  id: string;
  pricing: OrPricingBlock;
}

export type OrPricedRow = OrDirectoryRow & OrPriceableRow;

export interface OrMetaEntry {
  intelligenceIndex?: number;
  contextWindow?: number;
  expiresAt?: string | null;
}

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
