import { MAX_DIRECTORY_ROWS } from "@/server/formats/limits";
import { isRecord } from "@/server/formats/scalars";
import { isOrDirectoryRow, type OrMetaEntry } from "./wire";
import { hasDynamicPricing, pricingOfValidRow, recordPricing, type PricingRecord } from "./directory-pricing";
import { recordMeta } from "./directory-meta";

export type { PricingEntry } from "./directory-pricing";

export interface DirectoryCacheEntry {
  pricing: PricingRecord;
  meta: Record<string, OrMetaEntry>;
  pricingKeys: number;
}

interface DirectoryParseResult {
  entry: DirectoryCacheEntry;
  totalRows: number;
  missingPricing: number;
}

function fileDirectoryRow(
  raw: unknown,
  pricing: PricingRecord,
  meta: Record<string, OrMetaEntry>,
  seen: Set<string>,
): number | null {
  if (!isRecord(raw)) return null;
  recordMeta(meta, raw, seen);
  if (!isOrDirectoryRow(raw)) return null;
  const pricingEntry = pricingOfValidRow(raw);
  if (pricingEntry) return recordPricing(pricing, raw, pricingEntry, seen);
  return hasDynamicPricing(raw) ? 0 : null;
}

export function parseDirectoryRows(rows: readonly unknown[]): DirectoryParseResult {
  const pricing: PricingRecord = Object.create(null);
  const meta: Record<string, OrMetaEntry> = Object.create(null);
  const totalRows = rows.length;
  const count = Math.min(totalRows, MAX_DIRECTORY_ROWS);
  let missingPricing = totalRows - count;
  const seen = new Set<string>();
  let pricingKeys = 0;
  for (let i = 0; i < count; i++) {
    const filed = fileDirectoryRow(rows[i], pricing, meta, seen);
    if (filed === null) missingPricing += 1;
    else pricingKeys += filed;
  }
  return { entry: { pricing, meta, pricingKeys }, totalRows, missingPricing };
}
