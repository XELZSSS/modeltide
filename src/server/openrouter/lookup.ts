import { normalizeModelKey } from "@/shared/utils";

export type Lookup<T> = Map<string, T> | Record<string, T>;

const NORMALIZED_KEY_CACHE_MAX = 8192;
const normalizedKeyCache = new Map<string, string>();

export function normalizedModelKey(raw: string): string {
  const cached = normalizedKeyCache.get(raw);
  if (cached !== undefined) {
    normalizedKeyCache.delete(raw);
    normalizedKeyCache.set(raw, cached);
    return cached;
  }
  const normalized = normalizeModelKey(raw);
  normalizedKeyCache.set(raw, normalized);
  if (normalizedKeyCache.size > NORMALIZED_KEY_CACHE_MAX) {
    const oldest = normalizedKeyCache.keys().next();
    if (!oldest.done) normalizedKeyCache.delete(oldest.value);
  }
  return normalized;
}

export function lookupHit<T>(table: Lookup<T>, key: string): T | undefined {
  if (table instanceof Map) return table.get(key);
  if (Object.hasOwn(table, key)) return table[key];
  return undefined;
}

export function fillModelKeys(target: Set<string>, values: readonly unknown[]): void {
  target.clear();
  for (const value of values) if (typeof value === "string" && value !== "") target.add(value.toLowerCase());
  for (const value of values) {
    if (typeof value !== "string" || value === "") continue;
    const normalized = normalizedModelKey(value);
    if (normalized !== "") target.add(normalized);
  }
}
