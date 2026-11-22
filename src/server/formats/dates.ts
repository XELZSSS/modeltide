const ISO_DATE_CORE = String.raw`\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])`;
const ISO_LIKE_RE = new RegExp(`^${ISO_DATE_CORE}(?:[T ]\\S*)?$`);
const ISO_DATE_ONLY_RE = new RegExp(`^${ISO_DATE_CORE}$`);

export const isoDate = (v: unknown): string | null => {
  const t = typeof v === "string" ? v.trim() : "";
  return ISO_LIKE_RE.test(t) ? t : null;
};

const isoDateOnly = (t: string): string | null => {
  const s = t.trim();
  return ISO_DATE_ONLY_RE.test(s) ? s : null;
};

export const isoDatePrefix = (v: unknown): string | null =>
  typeof v === "string" ? isoDateOnly(v.slice(0, 10)) : null;
export function parseTs(v: unknown, positiveOnly = false): number {
  if (typeof v !== "string") return Number.NEGATIVE_INFINITY;
  const t = Date.parse(v);
  if (!Number.isFinite(t) || (positiveOnly && t <= 0)) return Number.NEGATIVE_INFINITY;
  return t;
}

export function sortByDateDesc<T>(items: T[], getDate: (item: T) => unknown): T[] {
  const stamped = items.map((item) => ({ item, ts: parseTs(getDate(item)) }));
  stamped.sort((a, b) => (a.ts === b.ts ? 0 : b.ts - a.ts));
  for (let i = 0; i < items.length; i++) items[i] = stamped[i]!.item;
  return items;
}
