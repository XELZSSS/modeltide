import { numCoerce, numCoerceNonNegative, textOrNull } from "@/server/formats/scalars";
import { PER_MILLION, perMillionOrNull } from "@/server/formats/limits";
import { fillModelKeys } from "./lookup";
import { OR_DYNAMIC_PRICING, type OrPricedRow } from "./wire";

export interface PricingEntry {
  input: number;
  output: number;
  cacheHit: number | null;
  cacheWrite: number | null;
}

export type PricingRecord = Record<string, PricingEntry>;

function buildPricingEntry(
  input: number | null,
  output: number | null,
  cacheHit: number | null,
  cacheWrite: number | null,
): PricingEntry | null {
  if (input == null || output == null) return null;
  return {
    input: input * PER_MILLION,
    output: output * PER_MILLION,
    cacheHit: perMillionOrNull(cacheHit),
    cacheWrite: perMillionOrNull(cacheWrite),
  };
}

export function pricingOfValidRow(raw: OrPricedRow): PricingEntry | null {
  const pricing = raw.pricing;
  const cacheWrite =
    numCoerceNonNegative(pricing.input_cache_write) ?? numCoerceNonNegative(pricing.input_cache_write_1h);
  return buildPricingEntry(
    numCoerceNonNegative(pricing.prompt),
    numCoerceNonNegative(pricing.completion),
    numCoerceNonNegative(pricing.input_cache_read),
    cacheWrite,
  );
}

export function hasDynamicPricing(raw: OrPricedRow): boolean {
  const pricing = raw.pricing;
  return numCoerce(pricing.prompt) === OR_DYNAMIC_PRICING && numCoerce(pricing.completion) === OR_DYNAMIC_PRICING;
}

export function recordPricing(record: PricingRecord, raw: OrPricedRow, entry: PricingEntry, seen: Set<string>): number {
  const id = textOrNull(raw.id);
  const slug = textOrNull(raw.canonical_slug);
  const variantAt = id === null ? -1 : id.lastIndexOf(":");
  const variantSuffix = id !== null && variantAt > 0 ? id.slice(variantAt) : "";
  const variantSlug = slug !== null && variantSuffix !== "" ? `${slug}${variantSuffix}` : null;
  const bareSlug = variantSuffix === "" ? slug : null;
  fillModelKeys(seen, [id, bareSlug, variantSlug]);
  let added = 0;
  for (const index of seen) {
    if (record[index] !== undefined) continue;
    record[index] = entry;
    added += 1;
  }
  return added;
}
