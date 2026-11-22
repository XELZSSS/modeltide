import { isRecord, numCoerce } from "@/server/formats/scalars";
import { parseTs } from "@/server/formats/dates";
import { isValidRowId } from "@/server/formats/content-guards";
import { isOrRankingRow } from "./wire";
import { MAX_RANKING_ROWS } from "@/server/formats/limits";
import { fillModelKeys, lookupHit, type Lookup } from "./lookup";

import type { OrMetaEntry, OrRankingRow } from "./wire";
import type { PricingEntry } from "./parse-directory";

const SUM_KEYS = ["total_prompt_tokens", "total_completion_tokens", "count"] as const;

function usageTotal(row: OrRankingRow): number {
  const p = numCoerce(row.total_prompt_tokens);
  const c = numCoerce(row.total_completion_tokens);
  return p == null && c == null ? -1 : (p ?? 0) + (c ?? 0);
}

interface Group {
  agg: OrRankingRow;
  dominant: OrRankingRow;
  dominantTokens: number;
  latest: OrRankingRow;
  latestTs: number;
  latestTokens: number;
  metric: number | null;
}

function changeToPercent(value: unknown): number | null {
  const n = numCoerce(value);
  return n == null ? null : n * 100;
}

export type PricingLookup = Lookup<PricingEntry>;

export function modelKeysOf(id: string, variantKey: string | undefined): Set<string> {
  const keys = new Set<string>();
  fillModelKeys(keys, [variantKey, id]);
  return keys;
}

function resolvePricing(pricing: PricingLookup, keys: Set<string>): PricingEntry | undefined {
  for (const key of keys) {
    const hit = lookupHit(pricing, key);
    if (hit) return hit;
  }
  return undefined;
}

export interface RankingScanStats {
  validRows: number;
  expiredRows: number;
}

export type MetaLookup = Lookup<OrMetaEntry>;

export function resolveExpiry(meta: MetaLookup | undefined, keys: Set<string>): string | null {
  if (!meta) return null;
  for (const key of keys) {
    const hit = lookupHit(meta, key);
    if (hit?.expiresAt) return hit.expiresAt;
  }
  return null;
}

function resolveContext(meta: MetaLookup | undefined, keys: Set<string>): number | null {
  if (!meta) return null;
  for (const key of keys) {
    const hit = lookupHit(meta, key);
    if (hit?.contextWindow != null) return hit.contextWindow;
  }
  return null;
}

function groupRows(rows: readonly unknown[], stats?: RankingScanStats): Map<string, Group> {
  const grouped = new Map<string, Group>();
  const count = Math.min(rows.length, MAX_RANKING_ROWS);
  let valid = 0;
  for (let i = 0; i < count; i++) {
    const raw: unknown = rows[i];
    if (!isRecord(raw)) continue;
    if (!isOrRankingRow(raw) || !isValidRowId(raw.model_permaslug)) continue;
    valid += 1;
    const row = raw;
    const id = row.model_permaslug.trim();
    const tokens = usageTotal(row);
    const ts = parseTs(row.date);
    const metric = numCoerce(row.rankingMetricValue);
    const group = grouped.get(id);
    if (!group) {
      grouped.set(id, {
        agg: { ...row, model_permaslug: id },
        dominant: row,
        dominantTokens: tokens,
        latest: row,
        latestTs: ts,
        latestTokens: tokens,
        metric,
      });
      continue;
    }
    const agg = group.agg;
    for (const k of SUM_KEYS) {
      const cur = numCoerce(agg[k]);
      const add = numCoerce(row[k]);
      if (cur == null && add == null) continue;
      agg[k] = (cur ?? 0) + (add ?? 0);
    }
    if (tokens > group.dominantTokens) {
      group.dominant = row;
      group.dominantTokens = tokens;
    }
    if (ts > group.latestTs || (ts === group.latestTs && tokens > group.latestTokens)) {
      group.latest = row;
      group.latestTs = ts;
      group.latestTokens = tokens;
    }
    if (metric != null && (group.metric == null || metric > group.metric)) group.metric = metric;
  }
  if (stats) stats.validRows = valid;
  return grouped;
}

interface RankedGroup {
  group: Group;
  derivedTokens: number;
}

function compareRanked(a: RankedGroup, b: RankedGroup): number {
  const am = a.group.metric;
  const bm = b.group.metric;
  if (am !== bm) {
    if (am == null) return 1;
    if (bm == null) return -1;
    return bm - am;
  }
  if (a.derivedTokens !== b.derivedTokens) return b.derivedTokens - a.derivedTokens;
  const aid = a.group.agg.model_permaslug;
  const bid = b.group.agg.model_permaslug;
  if (aid === bid) return 0;
  if (aid < bid) return -1;
  return 1;
}

export { groupRows, compareRanked, usageTotal, resolvePricing, resolveContext, changeToPercent };
