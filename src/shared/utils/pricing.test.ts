import { describe, expect, it } from "vitest";
import { modelPricing } from "@/test/fixtures";
import { PRICE_LEG_IDS, PRICE_LEGS, resolveEffectivePricing } from "./pricing";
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

describe("PRICE_LEGS", () => {
  it("maps every leg id onto its pricing field in display order", () => {
    const pricing = modelPricing();
    expect(PRICE_LEG_IDS).toEqual(["promptPrice", "completionPrice", "cacheHitPrice", "cacheWritePrice"]);
    expect(PRICE_LEG_IDS.map((leg) => PRICE_LEGS[leg](pricing))).toEqual([
      pricing.input,
      pricing.output,
      pricing.cacheHit,
      pricing.cacheWrite,
    ]);
  });
});
const costScenario = (fields: Partial<CostScenario> = {}): CostScenario => ({
  dailyInputM: 2,
  dailyOutputM: 1,
  dailyReasoningM: 2,
  cacheHitRate: 0.5,
  cacheWriteRate: 0.1,
  daysPerMonth: 22,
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
  });
});
