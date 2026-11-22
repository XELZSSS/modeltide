const CURSORBENCH_COLUMNS = ["rank", "model", "score", "costPerTask", "tokensPerTask", "stepsPerTask"] as const;

type CursorBenchColumn = (typeof CURSORBENCH_COLUMNS)[number];

export const CURSORBENCH_CELL_COUNT = CURSORBENCH_COLUMNS.length;

export type CursorBenchCells = readonly string[];

export function cellOf(cells: CursorBenchCells, column: CursorBenchColumn): string {
  return cells[CURSORBENCH_COLUMNS.indexOf(column)] ?? "";
}
