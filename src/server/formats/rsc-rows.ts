import { mapRows } from "./parse-rows";
import { parseFail, parseOk, type ParseResult } from "./parse-result";
import { parseRscPayload } from "./rsc-parser";

interface RscRowsSpec<T> {
  label: string;
  marker: string;
  find: (tree: unknown, marker: string) => Record<string, unknown>[] | null;
  map: (row: Record<string, unknown>) => T | null;
  dropped: (count: number) => string;
}

export function parseRscRows<T>(body: unknown, spec: RscRowsSpec<T>): ParseResult<T[]> {
  if (typeof body !== "string" || !body) return parseFail(`${spec.label} returned an empty body`);
  const scanned = parseRscPayload<Record<string, unknown>>(body, spec.marker, (tree) => spec.find(tree, spec.marker));
  if (!scanned.ok) return parseFail(`${spec.label} parse failed: ${scanned.error}`);
  const { rows, dropped } = mapRows(scanned.data, spec.map);
  return parseOk(rows, dropped > 0 ? [spec.dropped(dropped)] : []);
}
