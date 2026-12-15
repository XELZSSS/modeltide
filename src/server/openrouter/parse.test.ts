import { beforeEach, describe, expect, it } from "vitest";
import { creatorFromSlug } from "./naming";
import { mapModels } from "./parse-rankings";
import { parseDirectoryRows, type PricingEntry } from "./parse-directory";
import { isOrDirectoryRow, isOrRankingRow, type OrRankingRow } from "./wire";
import type { MetaLookup, RankingScanStats } from "./aggregate";
import { resetModuleCachesForTests } from "../cache/service";

describe("parse-rankings", () => {
  beforeEach(() => resetModuleCachesForTests());

  type RankTestRow = OrRankingRow & { rankingMetricValue?: number };

  function rankRow(over: Partial<RankTestRow> = {}): RankTestRow {
    return {
      date: "2026-08-01",
      model_permaslug: "openai/gpt-6-1-sol-20260922",
      variant: "std",
      variant_permaslug: "openai/gpt-6-1-sol-20260922",
      total_completion_tokens: 50,
      total_prompt_tokens: 100,
      count: 2,
      change: 1,
      ...over,
    };
  }

  function rankSameSlugRow(modelPermaslug: string, over: Partial<RankTestRow> = {}): RankTestRow {
    return rankRow({ model_permaslug: modelPermaslug, variant_permaslug: modelPermaslug, ...over });
  }

  function rankMetricRow(modelPermaslug: string, promptTokens: number, rankingMetricValue?: number): RankTestRow {
    return rankSameSlugRow(modelPermaslug, {
      total_prompt_tokens: promptTokens,
      total_completion_tokens: 0,
      rankingMetricValue,
    });
  }

  const FREE_PRICING: PricingEntry = { input: 0, output: 0, cacheHit: 0, cacheWrite: 0 };

  const pricing = new Map<string, PricingEntry>([
    ["openai/gpt-6-1-sol-20260922", { input: 1, output: 2, cacheHit: 0.5, cacheWrite: 1.5 }],
  ]);

  const noPricing = new Map<string, PricingEntry>();
  const freePricing = new Map<string, PricingEntry>([["a/b", FREE_PRICING]]);

  function emptyStats(): RankingScanStats {
    return { validRows: 0, expiredRows: 0 };
  }

  function metaWith(entries: Record<string, { expiresAt: string }>): MetaLookup {
    return entries as unknown as MetaLookup;
  }

  const retiredOldModel = metaWith({ "old-model": { expiresAt: "2020-01-01" } });

  describe("creatorFromSlug", () => {
    it.each([
      ["openai/gpt-6-1-sol-20260922", "OpenAI"],
      ["z-ai/glm-5", "Z.ai"],
      ["text-embedding-3-large", "Unknown"],
    ])("creatorFromSlug(%s) -> %s", (slug, expected) => {
      expect(creatorFromSlug(slug)).toBe(expected);
    });
  });

  describe("mapModels", () => {
    it("aggregates rows by permaslug: dominant variant and pricing, newest change", () => {
      const models = mapModels(
        [
          rankRow(),
          rankRow({ date: "2026-08-02", total_prompt_tokens: 10, change: null }),
          rankRow({
            date: "2026-08-03",
            variant: "batch",
            variant_permaslug: "openai/gpt-6-1-sol-20260922:batch",
            total_prompt_tokens: 0,
            total_completion_tokens: 0,
            count: 0,
            change: -0.9,
          }),
        ],
        pricing,
      );
      expect(models).toHaveLength(1);
      expect(models[0]).toMatchObject({
        id: "openai/gpt-6-1-sol-20260922",
        name: "GPT 6 1 SOL 20260922",
        creator: "OpenAI",
        variant: "std",
        promptTokens: 110,
        completionTokens: 100,
        totalTokens: 210,
        requestCount: 4,
        change: -90,
        pricing: pricing.get("openai/gpt-6-1-sol-20260922"),
      });
      expect(models[0]!.isFree).toBe(false);

      const [free] = mapModels([rankSameSlugRow("a/b")], freePricing);
      expect(free).toMatchObject({ pricing: FREE_PRICING, isFree: true });
      const [unpriced] = mapModels([rankSameSlugRow("c/d")], noPricing);
      expect(unpriced).toMatchObject({ pricing: null, isFree: false });
    });

    it("ranks by the upstream metric, not by the summed window total", () => {
      const models = mapModels(
        [
          rankMetricRow("a/window", 500, 400),
          rankSameSlugRow("a/window", {
            variant_permaslug: "a/window:batch",
            date: "2026-07-20",
            total_prompt_tokens: 500,
            total_completion_tokens: 0,
            rankingMetricValue: 600,
          }),
          rankMetricRow("b/day", 700, 700),
        ],
        noPricing,
      );
      expect(models.map((m) => m.id)).toEqual(["b/day", "a/window"]);
      expect(models.map((m) => m.totalTokens)).toEqual([700, 1000]);
    });
  });

  describe("mapModels retirement accounting", () => {
    it("drops retired models, keeps the surviving order and counts the drop", () => {
      const stats = emptyStats();
      const rows = [rankSameSlugRow("old-model"), rankSameSlugRow("live-model"), rankSameSlugRow("other-model")];
      expect(mapModels(rows, noPricing, stats, retiredOldModel).map((model) => model.id)).toEqual([
        "live-model",
        "other-model",
      ]);
      expect(stats.validRows).toBe(3);
      expect(stats.expiredRows).toBe(1);
    });
  });
});

describe("parse-directory", () => {
  beforeEach(() => resetModuleCachesForTests());

  const pricedRow = (id: string, prompt: string, completion: string, cacheRead: string, cacheWrite: string) => ({
    id,
    pricing: { prompt, completion, input_cache_read: cacheRead, input_cache_write: cacheWrite },
  });

  const NOT_APPLICABLE = "-1";

  describe("parseDirectoryRows", () => {
    it("scales legs to per-million, nulls the -1 sentinels and mirrors a variant id onto its canonical slug", () => {
      const { entry } = parseDirectoryRows([
        pricedRow("acme/dynamic-model", "0.000001", "0.000002", NOT_APPLICABLE, NOT_APPLICABLE),
        pricedRow("acme/cached-model", "0.000003", "0.000015", "0.0000003", "0.00000375"),
      ]);
      expect(entry.pricing["acme/dynamic-model"]).toEqual({ input: 1, output: 2, cacheHit: null, cacheWrite: null });
      expect(entry.pricing["acme/cached-model"]).toEqual({ input: 3, output: 15, cacheHit: 0.3, cacheWrite: 3.75 });

      const mirrored = parseDirectoryRows([
        {
          id: "acme/model-2:free",
          canonical_slug: "acme/model-2-20260910",
          pricing: { prompt: "0", completion: "0" },
        },
      ]).entry;
      const free = { input: 0, output: 0, cacheHit: null, cacheWrite: null };
      expect(mirrored.pricing["acme/model-2:free"]).toEqual(free);
      expect(mirrored.pricing["acme/model-2-20260910:free"]).toEqual(free);
    });
  });
});

describe("or-wire", () => {
  describe("isOrRankingRow", () => {
    it("requires a string permaslug and does not require the numeric fields", () => {
      expect(isOrRankingRow({ model_permaslug: "openai/gpt-6-1-sol-20260922" })).toBe(true);
      expect(isOrRankingRow({ model_permaslug: "a/b", total_prompt_tokens: null })).toBe(true);
      expect(isOrRankingRow({})).toBe(false);
      expect(isOrRankingRow({ model_permaslug: 42 })).toBe(false);
      expect(isOrRankingRow("openai/gpt-6-1-sol-20260922")).toBe(false);
    });
  });

  describe("isOrDirectoryRow", () => {
    it("requires an id and a pricing object", () => {
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922", pricing: {} })).toBe(true);
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922" })).toBe(false);
      expect(isOrDirectoryRow({ id: "openai/gpt-6-1-sol-20260922", pricing: null })).toBe(false);
      expect(isOrDirectoryRow({ pricing: {} })).toBe(false);
    });
  });
});
