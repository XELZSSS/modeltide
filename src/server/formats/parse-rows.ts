import { isRecord } from "./scalars";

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
