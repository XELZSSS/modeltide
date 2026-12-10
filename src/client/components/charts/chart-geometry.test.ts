import { describe, expect, it } from "vitest";
import { donutSlicePath, polarPoint, polygonPoints, tickValues } from "./chart-geometry";

describe("polarPoint", () => {
  it("places 0 rad at the top and increases clockwise", () => {
    expect(polarPoint(100, 100, 80, 0)).toEqual({ x: 100, y: 20 });
    const right = polarPoint(100, 100, 80, Math.PI / 2);
    expect(right.x).toBeCloseTo(180);
    expect(right.y).toBeCloseTo(100);
    const bottom = polarPoint(100, 100, 80, Math.PI);
    expect(bottom.x).toBeCloseTo(100);
    expect(bottom.y).toBeCloseTo(180);
    const left = polarPoint(100, 100, 80, (3 * Math.PI) / 2);
    expect(left.x).toBeCloseTo(20);
    expect(left.y).toBeCloseTo(100);
  });
});

describe("donutSlicePath", () => {
  it("draws a quarter slice with one arc per radius", () => {
    const path = donutSlicePath(100, 100, 80, 50, 0, Math.PI / 2);
    expect(path.startsWith("M 100 20")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
    expect(path.match(/A /g)).toHaveLength(2);
  });

  it("draws a three-quarter slice with large-arc flags", () => {
    const path = donutSlicePath(100, 100, 80, 50, 0, (3 * Math.PI) / 2);
    expect(path.match(/A /g)).toHaveLength(2);
    expect(path).toContain(" 1 1 ");
  });

  it("draws a full-circle slice as four half arcs so it renders at all", () => {
    const path = donutSlicePath(100, 100, 80, 50, 0, Math.PI * 2);
    expect(path.match(/A /g)).toHaveLength(4);
    expect(path.endsWith("Z")).toBe(true);
  });
});

describe("polygonPoints", () => {
  it("joins points as x,y pairs", () => {
    expect(
      polygonPoints([
        { x: 1, y: 2 },
        { x: 3, y: 4 },
      ]),
    ).toBe("1,2 3,4");
  });
});

describe("tickValues", () => {
  it("steps from 0 to max inclusive", () => {
    expect(tickValues(100, 20)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(tickValues(0, 20)).toEqual([0]);
  });

  it("falls back to the endpoints for a non-positive step", () => {
    expect(tickValues(90, 0)).toEqual([0, 90]);
  });
});
