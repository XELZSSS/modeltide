import { describe, expect, it } from "vitest";
import { aaModel, modelPricing, t } from "@/test/fixtures";
import {
  buildMetricRows,
  buildPriceRows,
  buildRadarData,
  computeWinners,
  radarMaxFor,
  type CompareRow,
} from "./compare-logic";

interface Scored {
  id: string;
  score: number | null;
}

const scoreRow = (over: Partial<CompareRow<Scored>> = {}): CompareRow<Scored> => ({
  id: "score",
  label: "score",
  getNumeric: (m) => m.score,
  bestIs: "max",
  ...over,
});
const byId = (m: Scored): string => m.id;

describe("computeWinners", () => {
  it("marks the maximum as win and leaves the rest unmarked", () => {
    const winners = computeWinners(
      [scoreRow()],
      [
        { id: "a", score: 10 },
        { id: "b", score: 5 },
      ],
      byId,
    );
    expect(winners.get("score")?.get("a")).toBe("win");
    expect(winners.get("score")?.has("b")).toBe(false);
  });

  it("marks the minimum as win when bestIs is min", () => {
    const winners = computeWinners(
      [scoreRow({ bestIs: "min" })],
      [
        { id: "a", score: 10 },
        { id: "b", score: 5 },
      ],
      byId,
    );
    expect(winners.get("score")?.get("b")).toBe("win");
    expect(winners.get("score")?.has("a")).toBe(false);
  });

  it("marks the worst as loss when worstIs is set", () => {
    const winners = computeWinners(
      [scoreRow({ worstIs: "min" })],
      [
        { id: "a", score: 10 },
        { id: "b", score: 5 },
        { id: "c", score: 7 },
      ],
      byId,
    );
    expect(winners.get("score")?.get("a")).toBe("win");
    expect(winners.get("score")?.get("b")).toBe("loss");
    expect(winners.get("score")?.has("c")).toBe(false);
  });

  it("produces no verdict when every value ties", () => {
    const winners = computeWinners(
      [scoreRow()],
      [
        { id: "a", score: 5 },
        { id: "b", score: 5 },
      ],
      byId,
    );
    expect(winners.has("score")).toBe(false);
  });

  it("skips rows with fewer than two finite values", () => {
    const winners = computeWinners(
      [scoreRow()],
      [
        { id: "a", score: 10 },
        { id: "b", score: null },
        { id: "c", score: Number.NaN },
      ],
      byId,
    );
    expect(winners.has("score")).toBe(false);
  });
});

describe("buildRadarData", () => {
  it("keeps only metrics with at least two finite values and caps percents at 100", () => {
    const rows = buildRadarData(t, [
      aaModel({ id: "m1", intelligence_index: 80, coding_index: 60, benchmarks: { gpqa: 0.5 } }),
      aaModel({ id: "m2", intelligence_index: 40, coding_index: null, benchmarks: { gpqa: 1.5 } }),
    ]);
    const byMetric = new Map(rows.map((r) => [r.metric, r.values]));
    expect(byMetric.get("intelligence")).toEqual({ m1: 80, m2: 40 });
    expect(byMetric.get("gpqa")).toEqual({ m1: 50, m2: 100 });
    expect(byMetric.has("coding")).toBe(false);
  });

  it("keeps the first value when a model id repeats", () => {
    const rows = buildRadarData(t, [
      aaModel({ id: "dup", intelligence_index: 10 }),
      aaModel({ id: "dup", intelligence_index: 99 }),
      aaModel({ id: "other", intelligence_index: 20 }),
    ]);
    const intelligence = rows.find((r) => r.metric === "intelligence");
    expect(intelligence?.values).toEqual({ dup: 10, other: 20 });
  });
});

describe("radarMaxFor", () => {
  it("rounds the peak up to the axis step with a floor of 100", () => {
    expect(radarMaxFor([])).toBe(100);
    expect(radarMaxFor([{ metric: "x", values: {} }])).toBe(100);
    expect(radarMaxFor([{ metric: "x", values: { a: 80 } }])).toBe(100);
    expect(radarMaxFor([{ metric: "x", values: { a: 81 } }])).toBe(100);
    expect(radarMaxFor([{ metric: "x", values: { a: 101 } }])).toBe(120);
  });
});

describe("buildMetricRows / buildPriceRows", () => {
  it("clamps negative index scores to zero and converts benchmark ratios to percents", () => {
    const rows = buildMetricRows(t);
    const byIdRow = new Map(rows.map((r) => [r.id, r]));
    expect(byIdRow.get("intelligence")?.bestIs).toBe("max");
    expect(byIdRow.get("intelligence")?.getNumeric(aaModel({ intelligence_index: -5 }))).toBe(0);
    expect(byIdRow.get("gpqa")?.getNumeric(aaModel({ benchmarks: { gpqa: 0.25 } }))).toBe(25);
    expect(byIdRow.get("gpqa")?.getNumeric(aaModel({ benchmarks: { gpqa: 1.5 } }))).toBe(100);
    expect(byIdRow.get("gpqa")?.getNumeric(aaModel({ benchmarks: {} }))).toBeNull();
  });

  it("reads each price leg from pricing and reports null without pricing", () => {
    const rows = buildPriceRows(t);
    const byIdRow = new Map(rows.map((r) => [r.id, r]));
    expect(rows.every((r) => r.bestIs === "min")).toBe(true);
    const priced = aaModel({ pricing: modelPricing() });
    expect(byIdRow.get("promptPrice")?.getNumeric(priced)).toBe(1);
    expect(byIdRow.get("completionPrice")?.getNumeric(priced)).toBe(4);
    expect(byIdRow.get("cacheHitPrice")?.getNumeric(priced)).toBe(0.25);
    expect(byIdRow.get("cacheWritePrice")?.getNumeric(priced)).toBe(1.25);
    expect(byIdRow.get("promptPrice")?.getNumeric(aaModel({ pricing: null }))).toBeNull();
  });
});
