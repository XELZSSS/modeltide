import { isRecord } from "./scalars";

export type ParseResult<T> = { ok: true; data: T; warnings: string[] } | { ok: false; error: string };

export const parseOk = <T>(data: T, warnings: string[] = []): ParseResult<T> => ({ ok: true, data, warnings });

export const parseFail = (error: string): ParseResult<never> => ({ ok: false, error });

interface MappedRows<T> {
  rows: T[];
  dropped: number;
}

export function mapRows<T>(
  raw: readonly unknown[],
  map: (row: Record<string, unknown>) => T | null,
  limit = Number.POSITIVE_INFINITY,
): MappedRows<T> {
  const rows: T[] = [];
  let dropped = 0;
  for (const item of raw) {
    if (rows.length >= limit) break;
    if (!isRecord(item)) {
      dropped += 1;
      continue;
    }
    const row = map(item);
    if (row === null) {
      dropped += 1;
      continue;
    }
    rows.push(row);
  }
  return { rows, dropped };
}

export const droppedWarning = (count: number, what: string): string => `Dropped ${count} ${what}`;

export function tryJsonParse(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function byNumberDesc<T>(score: (item: T) => number | null | undefined): (a: T, b: T) => number {
  return (a, b) => {
    const sa = score(a);
    const sb = score(b);
    if (sa == null && sb == null) return 0;
    return (sb ?? Number.NEGATIVE_INFINITY) - (sa ?? Number.NEGATIVE_INFINITY);
  };
}
