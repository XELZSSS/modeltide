import { numOr } from "@/server/formats/scalars";
import type { OpenRouterRankEntry } from "@/shared/types";
import { categoryFrom, creatorFromSlug, titleFromSlug } from "./naming";
import { isRetiredRankEntry, todayIso } from "@/shared/config/time";
import type { PricingEntry } from "./directory-pricing";
import {
  compareRanked,
  changeToPercent,
  groupRows,
  modelKeysOf,
  resolveExpiry,
  resolveContext,
  resolvePricing,
  usageTotal,
  type MetaLookup,
  type PricingLookup,
  type RankingScanStats,
} from "./aggregate";

export type { RankingScanStats };

type RankedGroup = Parameters<typeof compareRanked>[0];

function isFreePricing(pricing: PricingEntry | undefined): boolean {
  if (pricing === undefined) return false;
  return (
    pricing.input === 0 &&
    pricing.output === 0 &&
    (pricing.cacheHit == null || pricing.cacheHit === 0) &&
    (pricing.cacheWrite == null || pricing.cacheWrite === 0)
  );
}

function rankEntry(
  ranked: RankedGroup,
  pricing: PricingLookup,
  meta: MetaLookup | undefined,
  today: string,
): OpenRouterRankEntry | null {
  const { agg: row, dominant, latest } = ranked.group;
  const id = row.model_permaslug;
  const keys = modelKeysOf(id, dominant.variant_permaslug);
  const expiresAt = resolveExpiry(meta, keys);
  if (isRetiredRankEntry(expiresAt, today)) return null;
  const name = titleFromSlug(id) || id;
  const resolved = resolvePricing(pricing, keys);
  const contextWindow = resolveContext(meta, keys);
  const promptTokens = numOr(row.total_prompt_tokens);
  const completionTokens = numOr(row.total_completion_tokens);
  return {
    id,
    name,
    creator: creatorFromSlug(id),
    category: categoryFrom(id, name),
    variant: dominant.variant || null,
    totalTokens: promptTokens + completionTokens,
    promptTokens,
    completionTokens,
    contextWindow,
    requestCount: numOr(row.count),
    change: changeToPercent(latest.change),
    pricing: resolved ?? null,
    isFree: isFreePricing(resolved),
    expiresAt,
  };
}

export function mapModels(
  rows: readonly unknown[],
  pricing: PricingLookup,
  stats?: RankingScanStats,
  meta?: MetaLookup,
): OpenRouterRankEntry[] {
  const today = todayIso();
  const ranked = Array.from(groupRows(rows, stats).values()).map((group) => ({
    group,
    derivedTokens: usageTotal(group.agg),
  }));
  ranked.sort(compareRanked);
  const out: OpenRouterRankEntry[] = [];
  for (const group of ranked) {
    const entry = rankEntry(group, pricing, meta, today);
    if (entry === null) {
      if (stats) stats.expiredRows += 1;
      continue;
    }
    out.push(entry);
  }
  return out;
}
