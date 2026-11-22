import { describe, expect, it } from "vitest";
import { DEFAULT_PAGE_SIZE, MOBILE_PAGE_SIZE, paginate } from "./paging";
import type { RowListProps } from "./table-columns";
import { useRowList } from "./use-row-list";

interface PagingRow {
  id: string;
  name: string;
}

interface RowListItem {
  id: string;
  name: string;
}

const pagingRows = (count: number, prefix = "row"): PagingRow[] =>
  Array.from({ length: count }, (_, i) => ({ id: `${prefix}-${i}`, name: `${prefix} ${i}` }));

const byId = (row: PagingRow) => row.id;

const PAGE_SIZE_CASES: ReadonlyArray<[count: number, pageSize: number, pages: number, size: number]> = [
  [25, DEFAULT_PAGE_SIZE, 2, DEFAULT_PAGE_SIZE],
  [25, MOBILE_PAGE_SIZE, 3, MOBILE_PAGE_SIZE],
  [25, 0, 2, DEFAULT_PAGE_SIZE],
];

const propsOf = (rows: RowListItem[], expandedRowId: string | null) =>
  ({
    pagedData: rows,
    getRowId: (row: RowListItem) => row.id,
    getRowName: (row: RowListItem) => row.name,
    expandedRowId,
  }) as unknown as RowListProps<RowListItem>;

describe("paging", () => {
  describe("paginate", () => {
    it.each(PAGE_SIZE_CASES)("pages %i rows with page size %s into %i pages", (count, pageSize, pages, size) => {
      const paged = paginate(pagingRows(count), byId, pageSize, 1);
      expect(paged.totalPages).toBe(pages);
      expect(paged.page).toBe(1);
      expect(paged.pagedData).toHaveLength(size);
      expect(paged.pagedData[0]!.id).toBe("row-0");
    });

    it("drops duplicate rows by id and clamps the requested page to the available range", () => {
      const deduped = paginate([...pagingRows(3), { id: "row-1", name: "dup" }], byId, DEFAULT_PAGE_SIZE, 1);
      expect(deduped.dedupedData.map(byId)).toEqual(["row-0", "row-1", "row-2"]);
      expect(deduped.totalPages).toBe(1);

      expect(paginate(pagingRows(45), byId, DEFAULT_PAGE_SIZE, 0).page).toBe(1);
      const last = paginate(pagingRows(45), byId, DEFAULT_PAGE_SIZE, 999);
      expect(last.page).toBe(3);
      expect(last.pagedData).toHaveLength(5);
    });

    it("reports page 1 and no pages for an empty data set", () => {
      const paged = paginate([] as PagingRow[], byId, DEFAULT_PAGE_SIZE, 1);
      expect(paged.totalPages).toBe(0);
      expect(paged.page).toBe(1);
      expect(paged.pagedData).toEqual([]);
    });
  });
});

describe("use-row-list", () => {
  describe("useRowList", () => {
    it("derives ids, names and the expanded flag, falling back to a positional id when blank", () => {
      const { rows } = useRowList(
        propsOf(
          [
            { id: "a", name: "Alpha" },
            { id: "b", name: "Beta" },
          ],
          "b",
        ),
      );
      expect(rows.map((row) => [row.id, row.name, row.expanded])).toEqual([
        ["a", "Alpha", false],
        ["b", "Beta", true],
      ]);

      const blank = useRowList(
        propsOf(
          [
            { id: "", name: "First" },
            { id: "", name: "Second" },
          ],
          "row-1",
        ),
      );
      expect(blank.rows.map((row) => row.id)).toEqual(["row-0", "row-1"]);
      expect(blank.rows.map((row) => row.expanded)).toEqual([false, true]);
    });
  });
});
