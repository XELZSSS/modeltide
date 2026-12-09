import { describe, expect, it } from "vitest";
import type { AaRow } from "../wire";
import { assembleModels } from "./assemble";
import { mergeBySlug } from "./model-merge";

function row(fields: Record<string, unknown>): AaRow {
  return fields as unknown as AaRow;
}

function get(r: AaRow, key: string): unknown {
  return (r as unknown as Record<string, unknown>)[key];
}

describe("mergeBySlug", () => {
  it("applies enrichment patches without overwriting with null and without mutating the catalog row", () => {
    const catalog = row({
      slug: "gpt-a",
      name: "GPT A",
      intelligenceIndex: 10,
      omniscienceBreakdown: { accuracy: 0.5, attemptRate: 0.6 },
    });
    const merged = mergeBySlug(
      [catalog],
      [
        row({
          slug: "gpt-a",
          intelligenceIndex: 20,
          price1mInputTokens: 2,
          omniscienceBreakdown: { hallucinationRate: 0.1, accuracy: null },
        }),
        row({ slug: "unknown-model", intelligenceIndex: 99 }),
      ],
    );
    expect(merged).toHaveLength(1);
    expect(get(merged[0]!, "intelligenceIndex")).toBe(20);
    expect(get(merged[0]!, "price1mInputTokens")).toBe(2);
    expect(get(merged[0]!, "omniscienceBreakdown")).toEqual({
      accuracy: 0.5,
      attemptRate: 0.6,
      hallucinationRate: 0.1,
    });
    expect(get(catalog, "intelligenceIndex")).toBe(10);
  });

  it("drops catalog rows without a slug or name and keeps the first of a duplicate slug", () => {
    const merged = mergeBySlug([
      row({ slug: "dup", name: "First" }),
      row({ slug: "dup", name: "Second" }),
      row({ slug: "no-name" }),
      row({ name: "No Slug" }),
    ]);
    expect(merged).toHaveLength(1);
    expect(get(merged[0]!, "name")).toBe("First");
  });
});

describe("assembleModels", () => {
  it("compacts, sorts by intelligence, backfills from directory meta, and reports out-of-range ratios", () => {
    const { models, outOfRatio, backfilled } = assembleModels({
      indexModels: [
        row({ id: "gpt-a", slug: "gpt-a", pageSlug: "gpt-a", name: "GPT A", intelligenceIndex: 50 }),
        row({ id: "gpt-b", slug: "gpt-b", pageSlug: "gpt-b", name: "GPT B", intelligenceIndex: 90, analystAgent: 1.5 }),
        row({ id: "gpt-c", slug: "gpt-c", pageSlug: "gpt-c", name: "GPT C" }),
        row({ id: "", slug: "", pageSlug: "", name: "", intelligenceIndex: 10 }),
      ],
      modelsEnrich: [row({ slug: "gpt-a", price1mInputTokens: 3, price1mOutputTokens: 12 })],
      omniscienceEnrich: [],
      meta: {
        gptc: { intelligenceIndex: 66 },
        gptb: {},
      },
    });
    expect(models.map((m) => m.id)).toEqual(["gpt-b", "gpt-c", "gpt-a"]);
    expect(models.find((m) => m.id === "gpt-c")?.intelligence_index).toBe(66);
    expect(models.find((m) => m.id === "gpt-a")?.pricing?.input).toBe(3);
    expect(models.find((m) => m.id === "gpt-a")?.pricing?.output).toBe(12);
    expect(backfilled).toBe(1);
    expect(outOfRatio).toContain("analystAgent=1.5");
    expect(models.find((m) => m.id === "gpt-b")?.agentic_index).toBeNull();
  });

  it("leaves intelligence null when no meta entry matches", () => {
    const { models, backfilled } = assembleModels({
      indexModels: [row({ id: "lonely", slug: "lonely", pageSlug: "lonely", name: "Lonely" })],
      modelsEnrich: [],
      omniscienceEnrich: [],
      meta: null,
    });
    expect(models).toHaveLength(1);
    expect(models[0]?.intelligence_index).toBeNull();
    expect(backfilled).toBe(0);
  });
});
