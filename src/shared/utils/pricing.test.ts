import { describe, expect, it } from "vitest";
import { modelPricing } from "@/test/fixtures";
import {
  adjustPricingForScenario,
  isDeepSeekPeakTime,
  longContextPricing,
  resolveEffectivePricing,
  type PricingScenarioOptions,
} from "./pricing";
import { costFieldApplies, DEFAULT_COST_FIELDS, parseCostFields } from "@/shared/scenario";
import { estimateCost, type CostScenario } from "./cost";
import type { ModelPricing } from "@/shared/types/catalog";

const ALL_NULL_PRICING = { input: null, output: null, cacheHit: null, cacheWrite: null };

const UNUSABLE_LEGS = {
  input: Number.NaN,
  output: Number.POSITIVE_INFINITY,
  cacheHit: null,
  cacheWrite: undefined as unknown as null,
};

describe("resolveEffectivePricing", () => {
  it("passes finite legs through unchanged", () => {
    expect(resolveEffectivePricing(modelPricing())).toEqual({ input: 1, output: 4, cacheHit: 0.25, cacheWrite: 1.25 });
  });

  it.each([UNUSABLE_LEGS, null, undefined])("normalises the unusable or absent pricing %s to nulls", (pricing) => {
    expect(resolveEffectivePricing(pricing)).toEqual(ALL_NULL_PRICING);
  });
});

const costScenario = (fields: Partial<CostScenario> = {}): CostScenario => ({
  dailyInputM: 2,
  dailyOutputM: 1,
  dailyReasoningM: 2,
  cacheHitRate: 0.5,
  cacheWriteRate: 0.1,
  daysPerMonth: 22,
  avgPromptK: 64,
  cacheRetention: "short",
  peakMode: "peak",
  batch: false,
  ...fields,
});

const costMonthlyOf = (pricing: ModelPricing | null, fields: Partial<CostScenario> = {}) =>
  estimateCost(pricing, costScenario(fields))?.monthlyCost ?? null;

describe("cost", () => {
  describe("estimateCost", () => {
    it("mixes the cache tiers, the write tier and the uncached remainder", () => {
      const estimate = estimateCost(modelPricing(), costScenario())!;
      expect(estimate.monthlyCost).toBeCloseTo(292.6, 6);
      expect(estimate.blendedPrice).toBeCloseTo(2.66, 6);
      expect(estimate.blendedPrice! * estimate.dailyTokensM * 22).toBeCloseTo(estimate.monthlyCost!, 6);
    });

    it("returns no estimate for an unusable pricing", () => {
      expect(estimateCost(null, costScenario())).toBeNull();
      expect(estimateCost(modelPricing({ input: null }), costScenario())).toBeNull();
      expect(estimateCost(modelPricing({ output: null }), costScenario())).toBeNull();
    });

    it("counts at least one day per month", () => {
      expect(costMonthlyOf(modelPricing(), { daysPerMonth: 0 })).toBeCloseTo(13.3, 6);
    });

    it("returns null when the result is not finite", () => {
      expect(estimateCost(modelPricing({ output: Number.MAX_VALUE }), costScenario())?.monthlyCost).toBeNull();
    });

    it("caps the cache-write tier so hit plus write never exceed the input volume", () => {
      const estimate = estimateCost(
        modelPricing(),
        costScenario({ dailyOutputM: 0, dailyReasoningM: 0, cacheHitRate: 0.8, cacheWriteRate: 0.5 }),
      );
      // Write tier capped to 0.2: rate = 0.8*0.25 + 0.2*1.25 = 0.45 per 1M input tokens.
      expect(estimate?.blendedPrice).toBeCloseTo(0.45, 9);
    });

    it("bills long-context OpenAI prompts at the long-context tier", () => {
      const estimate = estimateCost(
        longContextPricing(modelPricing(), "OpenAI", 300),
        costScenario({ dailyOutputM: 0, dailyReasoningM: 0, cacheHitRate: 0, cacheWriteRate: 0 }),
      );
      // Long tier: input $2/MTok (x2), so 2M input tokens/day costs $4/day, $88/month.
      expect(estimate?.monthlyCost).toBeCloseTo(88, 9);
      expect(estimate?.blendedPrice).toBeCloseTo(2, 9);
    });

    it("bills hits at the input price when cache tiers are absent", () => {
      const estimate = estimateCost(
        modelPricing({ cacheHit: null, cacheWrite: null }),
        costScenario({ dailyOutputM: 0, dailyReasoningM: 0 }),
      );
      expect(estimate?.blendedPrice).toBeCloseTo(1, 9);
    });
  });
});

describe("longContextPricing", () => {
  const pricing = modelPricing();

  it("scales OpenAI legs at or above the 272K prompt threshold", () => {
    const scaled = { input: 2, output: 6, cacheHit: 0.5, cacheWrite: 2.5 };
    expect(longContextPricing(pricing, "OpenAI", 300)).toEqual(scaled);
    expect(longContextPricing(pricing, "OpenAI", 272)).toEqual(scaled);
  });

  it("does not scale models whose context window cannot reach the threshold", () => {
    const scaled = { input: 2, output: 6, cacheHit: 0.5, cacheWrite: 2.5 };
    expect(longContextPricing(pricing, "OpenAI", 300, 128_000)).toBe(pricing);
    expect(longContextPricing(pricing, "OpenAI", 300, 272_000)).toEqual(scaled);
    expect(longContextPricing(pricing, "OpenAI", 300, null)).toEqual(scaled);
  });

  it("leaves pricing unchanged below the threshold or for other providers", () => {
    expect(longContextPricing(pricing, "OpenAI", 64)).toBe(pricing);
    expect(longContextPricing(pricing, "Anthropic", 300)).toBe(pricing);
    expect(longContextPricing(null, "OpenAI", 300)).toBeNull();
  });
});

describe("parseCostFields avgPromptK", () => {
  it("defaults below the long-context threshold and falls back on invalid input", () => {
    expect(parseCostFields({ ...DEFAULT_COST_FIELDS }).avgPromptK).toBe(64);
    expect(parseCostFields({ ...DEFAULT_COST_FIELDS, avgPrompt: "300.5" }).avgPromptK).toBeCloseTo(300.5, 9);
    expect(parseCostFields({ ...DEFAULT_COST_FIELDS, avgPrompt: "-5" }).avgPromptK).toBe(64);
    expect(parseCostFields({ ...DEFAULT_COST_FIELDS, avgPrompt: "" }).avgPromptK).toBe(64);
  });

  it("parses retention, peak and batch modes with safe fallbacks", () => {
    const parsed = parseCostFields({
      ...DEFAULT_COST_FIELDS,
      cacheRetention: "long",
      peakMode: "auto",
      batchMode: "batch",
    });
    expect(parsed.cacheRetention).toBe("long");
    expect(parsed.peakMode).toBe("auto");
    expect(parsed.batch).toBe(true);
    const fallback = parseCostFields({
      ...DEFAULT_COST_FIELDS,
      cacheRetention: "bogus",
      peakMode: "bogus",
      batchMode: "bogus",
    });
    expect(fallback.cacheRetention).toBe("short");
    expect(fallback.peakMode).toBe("peak");
    expect(fallback.batch).toBe(false);
  });
});

describe("adjustPricingForScenario", () => {
  const pricing = modelPricing();
  const base: PricingScenarioOptions = { avgPromptK: 64, cacheRetention: "short", offPeak: false, batch: false };

  it("scales long cache writes for Anthropic and OpenAI only", () => {
    expect(adjustPricingForScenario(pricing, "Anthropic", { ...base, cacheRetention: "long" })).toEqual({
      input: 1,
      output: 4,
      cacheHit: 0.25,
      cacheWrite: 2,
    });
    expect(adjustPricingForScenario(pricing, "OpenAI", { ...base, cacheRetention: "long" })).toEqual({
      input: 1,
      output: 4,
      cacheHit: 0.25,
      cacheWrite: 2.5,
    });
    expect(adjustPricingForScenario(pricing, "Google", { ...base, cacheRetention: "long" })).toEqual(pricing);
  });

  it("halves DeepSeek legs off-peak and batch legs for eligible providers", () => {
    const halved = { input: 0.5, output: 2, cacheHit: 0.125, cacheWrite: 0.625 };
    expect(adjustPricingForScenario(pricing, "DeepSeek", { ...base, offPeak: true })).toEqual(halved);
    expect(adjustPricingForScenario(pricing, "Anthropic", { ...base, offPeak: true })).toEqual(pricing);
    expect(adjustPricingForScenario(pricing, "Google", { ...base, batch: true })).toEqual(halved);
    expect(adjustPricingForScenario(pricing, "DeepSeek", { ...base, batch: true })).toEqual(pricing);
  });

  it("composes long-context, retention and batch scaling for OpenAI", () => {
    expect(
      adjustPricingForScenario(pricing, "OpenAI", {
        avgPromptK: 300,
        cacheRetention: "long",
        offPeak: false,
        batch: true,
      }),
    ).toEqual({ input: 1, output: 3, cacheHit: 0.25, cacheWrite: 2.5 });
  });
});

describe("isDeepSeekPeakTime", () => {
  it("follows the weekday UTC peak windows", () => {
    expect(isDeepSeekPeakTime(new Date(Date.UTC(2026, 0, 5, 2)))).toBe(true);
    expect(isDeepSeekPeakTime(new Date(Date.UTC(2026, 0, 5, 7)))).toBe(true);
    expect(isDeepSeekPeakTime(new Date(Date.UTC(2026, 0, 5, 12)))).toBe(false);
    expect(isDeepSeekPeakTime(new Date(Date.UTC(2026, 0, 3, 2)))).toBe(false);
    expect(isDeepSeekPeakTime(new Date(Date.UTC(2026, 0, 4, 7)))).toBe(false);
  });
});

describe("costFieldApplies", () => {
  it("shows each provider scenario only for creators that offer it", () => {
    expect(costFieldApplies("avgPrompt", new Set(["openai"]))).toBe(true);
    expect(costFieldApplies("avgPrompt", new Set(["anthropic"]))).toBe(false);
    expect(costFieldApplies("cacheRetention", new Set(["anthropic"]))).toBe(true);
    expect(costFieldApplies("cacheRetention", new Set(["google"]))).toBe(false);
    expect(costFieldApplies("peakMode", new Set(["deepseek"]))).toBe(true);
    expect(costFieldApplies("peakMode", new Set(["openai", "anthropic"]))).toBe(false);
    expect(costFieldApplies("batchMode", new Set(["google"]))).toBe(true);
    expect(costFieldApplies("batchMode", new Set(["deepseek"]))).toBe(false);
    expect(costFieldApplies("dailyInput", new Set())).toBe(true);
  });
});
