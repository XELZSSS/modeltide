import { isValidRowId } from "@/server/formats/content-guards";
import { decodeEntities } from "@/server/formats/html-entities";
import { stripHtml } from "@/server/formats/html-to-text";
import { droppedWarning, parseFail, parseOk, type ParseResult } from "@/server/formats/parse";
import { numCoerce } from "@/server/formats/scalars";
import type { CursorBenchEntry } from "@/shared/types";
import { CURSORBENCH_CELL_COUNT, cellOf, type CursorBenchCells } from "./wire";

const TABLE_OPEN = "<table";
const TABLE_CLOSE = "</table>";
const BODY_OPEN = "<tbody";
const ROW_OPEN = "<tr";
const ROW_CLOSE = "</tr>";
const CELL_OPEN = "<td";
const CELL_CLOSE = "</td>";

const PERCENT_RE = /^\d+(?:\.\d+)?%$/;
const DIGITS_RE = /^\d+$/;
const NON_SLUG_RE = /[^a-z0-9]+/g;
const EDGE_DASH_RE = /^-+|-+$/g;

function cellTextOf(fragment: string): string {
  return decodeEntities(stripHtml(fragment));
}

function slugOf(label: string): string {
  return label.toLowerCase().replace(NON_SLUG_RE, "-").replace(EDGE_DASH_RE, "");
}

function percentOf(text: string): number | null {
  return PERCENT_RE.test(text) ? Number(text.slice(0, -1)) : null;
}

function moneyOf(text: string): number | null {
  return text.startsWith("$") ? numCoerce(text.slice(1).replace(/,/g, "")) : null;
}

function countOf(text: string): number | null {
  const digits = text.replace(/,/g, "");
  return DIGITS_RE.test(digits) ? Number(digits) : null;
}

function tableBodyOf(html: string): string {
  const table = html.indexOf(TABLE_OPEN);
  if (table === -1) return "";
  const end = html.indexOf(TABLE_CLOSE, table);
  const body = html.indexOf(BODY_OPEN, table);
  return end === -1 || body === -1 || body > end ? "" : html.slice(body, end);
}

function cellsOf(row: string): CursorBenchCells {
  const cells: string[] = [];
  let pos = 0;
  for (;;) {
    const start = row.indexOf(CELL_OPEN, pos);
    if (start === -1) return cells;
    const open = row.indexOf(">", start);
    const end = open === -1 ? -1 : row.indexOf(CELL_CLOSE, open);
    if (end === -1) return cells;
    cells.push(cellTextOf(row.slice(open + 1, end)));
    pos = end + CELL_CLOSE.length;
  }
}

function entryOf(cells: CursorBenchCells): CursorBenchEntry | null {
  if (cells.length < CURSORBENCH_CELL_COUNT) return null;
  const model = cellOf(cells, "model");
  const rank = countOf(cellOf(cells, "rank"));
  const score = percentOf(cellOf(cells, "score"));
  const id = slugOf(model);
  if (rank == null || score == null || !isValidRowId(id)) return null;
  return {
    id,
    model,
    rank,
    score,
    costPerTask: moneyOf(cellOf(cells, "costPerTask")),
    tokensPerTask: countOf(cellOf(cells, "tokensPerTask")),
    stepsPerTask: countOf(cellOf(cells, "stepsPerTask")),
  };
}

export function parseCursorBench(html: string): ParseResult<CursorBenchEntry[]> {
  const body = tableBodyOf(html);
  if (body === "") return parseFail("cursorbench: the page carried no leaderboard table");

  const rows: CursorBenchEntry[] = [];
  const seen = new Set<string>();
  let dropped = 0;
  let pos = 0;
  for (;;) {
    const start = body.indexOf(ROW_OPEN, pos);
    if (start === -1) break;
    const end = body.indexOf(ROW_CLOSE, start);
    if (end === -1) break;
    pos = end + ROW_CLOSE.length;
    const entry = entryOf(cellsOf(body.slice(start, end)));
    if (entry === null || seen.has(entry.id)) {
      dropped += 1;
      continue;
    }
    seen.add(entry.id);
    rows.push(entry);
  }

  if (rows.length === 0) return parseFail("cursorbench: the leaderboard table carried no usable row");
  return parseOk(rows, dropped > 0 ? [droppedWarning(dropped, "unparsable row(s)")] : []);
}
