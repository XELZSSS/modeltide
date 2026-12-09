import { balancedJsonSlice, type ScanSpend } from "./json-balance";
import { tryJsonParse } from "./parse";
import { findNeedlePositions, markerValueAt } from "./rsc-text";
import { MAX_NEEDLE_CANDIDATES, MAX_RSC_BYTES, MAX_SCAN_CHARS, STREAM_LINE_RE, type RscExtractor } from "./limits";
import { takeValue } from "./rsc-scan";

export function jsonCandidates(text: string): string[] {
  const prefixed = STREAM_LINE_RE.exec(text)?.[1];
  return prefixed !== undefined && prefixed !== text ? [prefixed, text] : [text];
}

function offerToMarkers<T>(
  tree: unknown,
  markers: readonly string[],
  results: (T[] | null)[],
  extract: RscExtractor<T>,
): number {
  let resolved = 0;
  for (let mi = 0; mi < markers.length; mi++) {
    if (results[mi]) continue;
    if (takeValue(results, mi, extract(tree, markers[mi]!))) resolved++;
  }
  return resolved;
}

const WINDOW_STEPS_CHARS = [64 * 1024, 512 * 1024, MAX_RSC_BYTES] as const;
const WINDOW_PREFIX_CHARS = 4096;

function oversizedTrees(
  line: string,
  idx: number,
  marker: string,
  needle: string,
  budgetChars: number,
): { trees: unknown[]; spent: number } {
  let spent = 0;
  const parse = (text: string): unknown | undefined => {
    if (text.length > MAX_RSC_BYTES || budgetChars - spent <= 0) return undefined;
    spent += text.length;
    return tryJsonParse(text);
  };
  const start = Math.max(0, idx - WINDOW_PREFIX_CHARS);
  for (const step of WINDOW_STEPS_CHARS) {
    if (budgetChars - spent <= 0) break;
    for (const candidate of jsonCandidates(line.slice(start, Math.min(line.length, idx + step)))) {
      const tree = parse(candidate);
      if (tree !== undefined) return { trees: [tree], spent };
    }
  }
  const valueAt = markerValueAt(line, idx, needle);
  if (valueAt === null) return { trees: [], spent };
  const open = line.charAt(valueAt);
  if (open !== "[" && open !== "{") return { trees: [], spent };
  const scan: ScanSpend = { chars: 0 };
  const slice = balancedJsonSlice(line, valueAt, Math.min(MAX_SCAN_CHARS, budgetChars - spent), scan);
  spent += scan.chars;
  if (slice == null) return { trees: [], spent };
  const value = tryJsonParse(slice);
  return value === undefined ? { trees: [], spent } : { trees: [{ [marker]: value }], spent };
}

function needlePositions(
  line: string,
  needles: readonly string[],
  results: readonly (unknown[] | null)[],
): { idx: number; mi: number }[] {
  const positions: { idx: number; mi: number }[] = [];
  for (let mi = 0; mi < needles.length; mi++) {
    if (results[mi]) continue;
    for (const idx of findNeedlePositions(line, needles[mi]!, MAX_NEEDLE_CANDIDATES)) {
      positions.push({ idx, mi });
    }
  }
  return positions.sort((a, b) => a.idx - b.idx);
}

export function scanOversizedMarkers<T>(
  line: string,
  markers: readonly string[],
  needles: readonly string[],
  results: (T[] | null)[],
  extract: RscExtractor<T>,
): number {
  let resolved = 0;
  let workLeft = MAX_SCAN_CHARS;
  for (const { idx, mi } of needlePositions(line, needles, results)) {
    if (workLeft <= 0) break;
    if (results[mi]) continue;
    const { trees, spent } = oversizedTrees(line, idx, markers[mi]!, needles[mi]!, workLeft);
    workLeft -= spent;
    for (const tree of trees) {
      resolved += offerToMarkers(tree, markers, results, extract);
      if (results[mi]) break;
    }
  }
  return resolved;
}
