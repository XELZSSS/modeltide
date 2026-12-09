import { UpstreamError } from "@/server/api/errors";
import { utf8ByteLength } from "@/shared/utils/hash";
import { MAX_RSC_BYTES, MAX_RSC_LINE_CHARS, type RscExtractor } from "./limits";
import { findMarkerValue, iterateLines, markerNeedle, rscNotFoundMessage } from "./rsc-text";
import { jsonCandidates, scanOversizedMarkers } from "./rsc-oversized";
import { takeValue } from "./rsc-scan";
import { droppedWarning, mapRows, parseFail, parseOk, tryJsonParse, type ParseResult } from "./parse";
function resolveLine<T>(
  line: string,
  markers: readonly string[],
  needles: readonly string[],
  results: (T[] | null)[],
  extract: RscExtractor<T>,
): number {
  const hits: number[] = [];
  for (let mi = 0; mi < markers.length; mi++) {
    if (!results[mi] && findMarkerValue(line, needles[mi]!) !== null) hits.push(mi);
  }
  if (hits.length === 0) return 0;
  let resolved = 0;
  for (const raw of jsonCandidates(line)) {
    const tree = tryJsonParse(raw);
    if (tree === undefined) continue;
    for (const mi of hits) {
      if (results[mi]) continue;
      if (takeValue(results, mi, extract(tree, markers[mi]!))) resolved++;
    }
    if (hits.every((mi) => results[mi] !== null)) break;
  }
  return resolved;
}

function resolvedRows<T>(results: readonly (T[] | null)[]): T[][] | null {
  const rows: T[][] = [];
  for (const entry of results) {
    if (entry === null) return null;
    rows.push(entry);
  }
  return rows;
}

export function parseRscPayloads<T>(
  body: unknown,
  markers: readonly string[],
  extract: RscExtractor<T>,
): ParseResult<T[][]> {
  if (typeof body !== "string") return parseFail("RSC body is not a string");
  const oversized =
    body.length > MAX_RSC_BYTES || (body.length * 3 > MAX_RSC_BYTES && utf8ByteLength(body) > MAX_RSC_BYTES);
  if (oversized) {
    return parseFail(`RSC body too large (${body.length} chars, limit ${MAX_RSC_BYTES} bytes)`);
  }
  const results: (T[] | null)[] = markers.map(() => null);
  const needles = markers.map(markerNeedle);
  let unresolved = markers.length;
  let maxLineLen = 0;
  try {
    for (const line of iterateLines(body)) {
      if (unresolved === 0) break;
      if (line.length > maxLineLen) maxLineLen = line.length;
      unresolved -=
        line.length > MAX_RSC_LINE_CHARS
          ? scanOversizedMarkers(line, markers, needles, results, extract)
          : resolveLine(line, markers, needles, results, extract);
    }
  } catch (err) {
    if (err instanceof UpstreamError) return parseFail(err.message);
    throw err;
  }
  const rows = resolvedRows(results);
  if (rows === null) {
    const missing = results.findIndex((entry) => entry === null);
    return parseFail(rscNotFoundMessage(markers[missing]!, body, maxLineLen));
  }
  return parseOk(rows);
}

export function parseRscPayload<T>(body: unknown, marker: string, extract: RscExtractor<T>): ParseResult<T[]> {
  const scanned = parseRscPayloads(body, [marker], extract);
  return scanned.ok ? parseOk(scanned.data[0]!) : scanned;
}

interface RscRowsSpec<T> {
  label: string;
  marker: string;
  find: (tree: unknown, marker: string) => Record<string, unknown>[] | null;
  map: (row: Record<string, unknown>) => T | null;
  what: string;
}

export function parseRscRows<T>(body: unknown, spec: RscRowsSpec<T>): ParseResult<T[]> {
  if (typeof body !== "string" || !body) return parseFail(`${spec.label} returned an empty body`);
  const scanned = parseRscPayload<Record<string, unknown>>(body, spec.marker, (tree) => spec.find(tree, spec.marker));
  if (!scanned.ok) return parseFail(`${spec.label} parse failed: ${scanned.error}`);
  const { rows, dropped } = mapRows(scanned.data, spec.map);
  return parseOk(rows, dropped > 0 ? [droppedWarning(dropped, spec.what)] : []);
}
