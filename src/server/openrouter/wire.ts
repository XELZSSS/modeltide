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

export interface OrAaBenchmarksBlock {
  intelligence_index?: unknown;
}

export interface OrDirectoryRow {
  id?: unknown;
  canonical_slug?: unknown;
  name?: unknown;
  benchmarks?: unknown;
  pricing?: unknown;
  expiration_date?: unknown;
}

export interface OrPriceableRow {
  id: string;
  pricing: OrPricingBlock;
}

export type OrPricedRow = OrDirectoryRow & OrPriceableRow;

export interface OrMetaEntry {
  intelligenceIndex?: number;
  expiresAt?: string | null;
}

export { aaBenchmarksOf, isOrDirectoryRow, isOrRankingRow } from "./wire-read";
