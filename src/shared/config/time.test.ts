import { describe, expect, it } from "vitest";
import {
  DEFAULT_TTL_MS,
  isRetiredRankEntry,
  PARTIAL_FAIL_TTL_MS,
  servedRankEntries,
  STATIC_TTL_MS,
  ttlFor,
} from "./time";

const TODAY = "2026-01-01";

const TTL_CASES: ReadonlyArray<[name: string, partial: boolean, normalTtl: number | undefined, expected: number]> = [
  ["a complete payload keeps its TTL", false, STATIC_TTL_MS, STATIC_TTL_MS],
  ["a degraded payload is shortened to a sixth", true, STATIC_TTL_MS, STATIC_TTL_MS / 6],
  ["a degraded default TTL never drops below the partial floor", true, DEFAULT_TTL_MS, PARTIAL_FAIL_TTL_MS],
];

const RETIREMENT_CASES: ReadonlyArray<[name: string, expiresAt: string | null, retired: boolean]> = [
  ["serves a row with no expiry at all", null, false],
  ["serves a row through the day before its expiry", "2026-01-02", false],
  ["retires a row on its expiry day, not the day after", TODAY, true],
];

describe("ttlFor", () => {
  it.each(TTL_CASES)("%s", (_name, partial, normalTtl, expected) => {
    expect(ttlFor(partial, normalTtl)).toBe(expected);
  });
});

describe("isRetiredRankEntry", () => {
  it.each(RETIREMENT_CASES)("%s", (_name, expiresAt, retired) => {
    expect(isRetiredRankEntry(expiresAt, TODAY)).toBe(retired);
  });
});

describe("servedRankEntries", () => {
  it("drops only the rows past their serving window and keeps the delivered order", () => {
    const rows = [
      { id: "live", expiresAt: null },
      { id: "later", expiresAt: "2026-02-01" },
      { id: "gone", expiresAt: TODAY },
    ];
    expect(servedRankEntries(rows, "2026-01-15").map((row) => row.id)).toEqual(["live", "later"]);
  });
});
