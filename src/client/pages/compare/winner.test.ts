import { type ReactElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { aaModel, t } from "@/test/fixtures";
import { TrendingDown, TrendingUp } from "@/client/components/ui/icons";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { CompareRow } from "@/client/utils/compare-logic";
import { WinnerMark, WinnerValue } from "./winner-marks";
import { makeWinnerRenderer } from "./winner-renderer";

function childElement(node: ReactNode, index: number): ReactElement | null {
  if (!Array.isArray(node)) return null;
  const child: unknown = node[index];
  if (child == null || typeof child !== "object") return null;
  return child as ReactElement;
}

describe("WinnerValue", () => {
  it("shows an up mark and success styling for a win", () => {
    const el = WinnerValue({ value: "42", winner: "win" }) as ReactElement;
    const props = el.props as { className?: string; children?: ReactNode };
    expect(props.className).toContain("text-success");
    expect(childElement(props.children, 1)?.type).toBe(WinnerMark);
  });

  it("shows a down mark and destructive styling for a loss", () => {
    const el = WinnerValue({ value: "42", winner: "loss" }) as ReactElement;
    const props = el.props as { className?: string; children?: ReactNode };
    expect(props.className).toContain("text-destructive");
    expect(childElement(props.children, 2)?.type).toBe(TrendingDown);
  });

  it("renders no mark and no winner styling when there is no verdict", () => {
    const el = WinnerValue({ value: "42", winner: null }) as ReactElement;
    const props = el.props as { className?: string; children?: ReactNode };
    expect(props.className).not.toContain("text-success");
    expect(childElement(props.children, 1)).toBeNull();
    expect(childElement(props.children, 2)).toBeNull();
  });
});

describe("makeWinnerRenderer", () => {
  const renderer = makeWinnerRenderer(t, (v) => "#" + String(v));
  const row: CompareRow<ArtificialAnalysisModel> = {
    id: "score",
    label: "score",
    bestIs: "max",
    getNumeric: (m) => m.intelligence_index,
  };

  it("shows the not-available label when the model has no numeric value", () => {
    const el = renderer(row, aaModel(), null) as ReactElement;
    expect(el.type).toBe("span");
    expect((el.props as { children?: ReactNode }).children).toBe("notAvailable");
  });

  it("formats numeric values and forwards the verdict", () => {
    const el = renderer({ ...row, getNumeric: () => 12 }, aaModel(), "win") as ReactElement;
    expect(el.type).toBe(WinnerValue);
    expect(el.props).toEqual({ value: "#12", winner: "win" });
  });

  it("keeps the TrendingUp icon marked aria-hidden", () => {
    const el = WinnerMark() as ReactElement;
    expect(el.type).toBe(TrendingUp);
    expect((el.props as { "aria-hidden"?: string })["aria-hidden"]).toBe("true");
  });
});
