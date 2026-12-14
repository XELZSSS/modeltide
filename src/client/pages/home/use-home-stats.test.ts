import { describe, expect, it } from "vitest";
import { t } from "@/test/fixtures";
import type { NormalizedHomeDashboard } from "@/client/api/decode/payload";
import { formatIndex, formatPercent, formatRatio } from "@/shared/utils";
import { computeHomeStats } from "./use-home-stats";

function dashboard(over: Partial<NormalizedHomeDashboard> = {}): NormalizedHomeDashboard {
  return {
    codingAgents: [{ id: "agent-1", agent: "Agent One", creator: "Acme", model: "m1", score: 88 }],
    opensource: [{ id: "org/model-x", downloads: 12345, task: "text-generation" }],
    openSourceTasks: [{ key: "text-generation", total: 10 }],
    intelligence: [{ id: "m1", name: "Model One", score: 91.26 }],
    coding: [{ id: "m1", name: "org/Model One", score: 0.876 }],
    usage: [{ id: "m2", name: "vendor/Model Two", totalTokens: 2_500_000 }],
    decision: [{ id: "m3", name: "Model Three", index: 77.4 }],
    providers: [
      { name: null, color: "#123456", avgSpeed: 42.5 },
      { name: "Acme", color: "#abcdef", avgSpeed: 10 },
    ],
    hallucinations: [{ name: "Model One", accuracy: 0.93 }],
    partial: false,
    malformed: false,
    ...over,
  };
}

const opts = { updatedAt: Date.UTC(2026, 0, 2, 3, 4, 5), lang: "en" };

describe("computeHomeStats", () => {
  it("shortens ids, falls back unknown providers, and formats each row kind", () => {
    const stats = computeHomeStats(dashboard(), t, opts);
    expect(stats.trendingStats).toEqual([{ label: "model-x", valueLabel: expect.any(String) }]);
    expect(stats.trendingStats[0]?.valueLabel).not.toBe("notAvailable");
    expect(stats.hallucinationStats).toEqual([{ label: "Model One", valueLabel: formatRatio(0.93, t) }]);
    expect(stats.providerStats[0]).toEqual({ name: "unknown", color: "#123456", avgSpeed: 42.5 });
    expect(stats.codingRows).toEqual([{ label: "Model One", valueLabel: formatPercent(0.876, t) }]);
    expect(stats.usageRows[0]?.label).toBe("Model Two");
    expect(stats.decisionRows).toEqual([{ label: "Model Three", valueLabel: expect.any(String) }]);
    expect(stats.codingAgents).toHaveLength(1);
  });

  it("builds KPIs from the first row of each list", () => {
    const stats = computeHomeStats(dashboard(), t, opts);
    expect(stats.kpis).toHaveLength(8);
    expect(stats.kpis[6]).toEqual({
      label: "decisionIndex",
      value: expect.any(String),
      detail: "Model Three",
    });
    expect(stats.kpis[6]?.value).not.toBe("notAvailable");
    expect(stats.kpis[7]).toEqual({ label: "codingAgents", value: "88", detail: "Agent One" });
    expect(stats.kpis[0]).toEqual({
      label: "intelligenceIndex",
      value: formatIndex(91.26),
      detail: "Model One",
    });
    expect(stats.kpis[2]?.detail).toBe("unknown");
    expect(stats.kpis[4]?.detail).toBe("Model Two");
  });

  it("strips parenthetical variant suffixes from KPI model details", () => {
    const stats = computeHomeStats(
      dashboard({
        intelligence: [{ id: "m1", name: "Model One (Max, Default Fallback)", score: 91.26 }],
        hallucinations: [{ name: "Model One (High)", accuracy: 0.93 }],
        decision: [{ id: "m3", name: "Model Three (xHigh)", index: 77.4 }],
      }),
      t,
      opts,
    );
    expect(stats.kpis[0]?.detail).toBe("Model One");
    expect(stats.kpis[1]?.detail).toBe("Model One");
    expect(stats.kpis[6]?.detail).toBe("Model Three");
  });

  it("falls back every KPI to not-available on an empty dashboard", () => {
    const stats = computeHomeStats(
      dashboard({
        codingAgents: [],
        opensource: [],
        openSourceTasks: [],
        intelligence: [],
        coding: [],
        usage: [],
        decision: [],
        providers: [],
        hallucinations: [],
        partial: true,
      }),
      t,
      opts,
    );
    expect(stats.kpis.every((kpi) => kpi.value === "notAvailable" && kpi.detail === "")).toBe(true);
    expect(stats.statusLine).toContain("dataPartial");
  });
});
