import type { CacheRetention, PeakMode } from "./cost";
import { isFiniteNumber } from "./number";
import type { ModelPricing } from "@/shared/types/catalog";
import type { TranslationKey } from "@/shared/i18n";

export type EffectivePricing = { [K in keyof ModelPricing]: number | null };

export type PriceLegId = "promptPrice" | "completionPrice" | "cacheHitPrice" | "cacheWritePrice";

export type PriceLegPick = (pricing: ModelPricing) => number | null | undefined;

export const PRICE_LEGS = {
  promptPrice: (p) => p.input,
  completionPrice: (p) => p.output,
  cacheHitPrice: (p) => p.cacheHit,
  cacheWritePrice: (p) => p.cacheWrite,
} as const satisfies Record<PriceLegId, PriceLegPick>;

export const PRICE_LEG_IDS = [
  "promptPrice",
  "completionPrice",
  "cacheHitPrice",
  "cacheWritePrice",
] as const satisfies readonly TranslationKey[];

const finiteOrNull = (v: unknown): number | null => (isFiniteNumber(v) ? v : null);

const OPENAI_LONG_CONTEXT_MIN_PROMPT_K = 272;

function scaleLeg(value: number | null, factor: number): number | null {
  return value == null || !isFiniteNumber(value) ? value : value * factor;
}

// OpenAI bills prompts above 272K tokens at long-context rates (input/cache legs x2, output
// x1.5); listed prices are the short-context standard tier, so scale them when the scenario's
// average prompt crosses the threshold. Providers without such a tier pass through unchanged.
export function longContextPricing(
  pricing: ModelPricing | null | undefined,
  creatorName: string | null | undefined,
  avgPromptK: number,
  contextWindowTokens?: number | null,
): ModelPricing | null | undefined {
  return longContextPricingForCreator(
    pricing,
    creatorName?.trim().toLowerCase() ?? "",
    avgPromptK,
    contextWindowTokens,
  );
}

function longContextPricingForCreator(
  pricing: ModelPricing | null | undefined,
  creator: string,
  avgPromptK: number,
  contextWindowTokens?: number | null,
): ModelPricing | null | undefined {
  if (!pricing || creator !== "openai") return pricing;
  if (!(avgPromptK >= OPENAI_LONG_CONTEXT_MIN_PROMPT_K)) return pricing;
  if (contextWindowTokens != null && contextWindowTokens < OPENAI_LONG_CONTEXT_MIN_PROMPT_K * 1000) return pricing;
  return {
    input: scaleLeg(pricing.input, 2),
    output: scaleLeg(pricing.output, 1.5),
    cacheHit: scaleLeg(pricing.cacheHit, 2),
    cacheWrite: scaleLeg(pricing.cacheWrite, 2),
  };
}

export function pricingTiersForScenario(scenario: {
  avgPromptK: number;
  cacheRetention: CacheRetention;
  peakMode: PeakMode;
  batch: boolean;
}): PricingScenarioOptions {
  return {
    avgPromptK: scenario.avgPromptK,
    cacheRetention: scenario.cacheRetention,
    offPeak: scenario.peakMode === "offpeak" || (scenario.peakMode === "auto" && !isDeepSeekPeakTime(new Date())),
    batch: scenario.batch,
  };
}

export interface PricingScenarioOptions {
  avgPromptK: number;
  cacheRetention: "short" | "long";
  offPeak: boolean;
  batch: boolean;
}

// DeepSeek peak windows (UTC, Mon-Fri; official holidays are not modelled): 01:00-04:00 and 06:00-10:00.
export function isDeepSeekPeakTime(date: Date): boolean {
  const day = date.getUTCDay();
  if (day < 1 || day > 5) return false;
  const hour = date.getUTCHours();
  return (hour >= 1 && hour < 4) || (hour >= 6 && hour < 10);
}

const BATCH_ELIGIBLE_CREATORS = new Set(["anthropic", "openai", "google"]);

// Applies the scenario's provider pricing tiers on top of the listed prices: OpenAI long-context
// rates, long cache-write retention (Anthropic 1h writes x1.6 of 5m, OpenAI 12h writes x2 of
// 30m), DeepSeek off-peak rates (half of peak), and the 50% batch discount where offered.
export function adjustPricingForScenario(
  pricing: ModelPricing | null | undefined,
  creatorName: string | null | undefined,
  scenario: PricingScenarioOptions,
  contextWindowTokens?: number | null,
): ModelPricing | null | undefined {
  const creator = creatorName?.trim().toLowerCase() ?? "";
  const base = longContextPricingForCreator(pricing, creator, scenario.avgPromptK, contextWindowTokens);
  if (!base) return base;
  let { input, output, cacheHit, cacheWrite } = base;
  if (scenario.cacheRetention === "long" && cacheWrite != null) {
    if (creator === "anthropic") cacheWrite = scaleLeg(cacheWrite, 1.6);
    else if (creator === "openai") cacheWrite = scaleLeg(cacheWrite, 2);
  }
  const scaleAll = (factor: number): void => {
    input = scaleLeg(input, factor);
    output = scaleLeg(output, factor);
    cacheHit = scaleLeg(cacheHit, factor);
    cacheWrite = scaleLeg(cacheWrite, factor);
  };
  if (creator === "deepseek" && scenario.offPeak) scaleAll(0.5);
  if (scenario.batch && BATCH_ELIGIBLE_CREATORS.has(creator)) scaleAll(0.5);
  return { input, output, cacheHit, cacheWrite };
}

export function resolveEffectivePricing(pricing: ModelPricing | null | undefined): EffectivePricing {
  return {
    input: finiteOrNull(pricing?.input),
    output: finiteOrNull(pricing?.output),
    cacheHit: finiteOrNull(pricing?.cacheHit),
    cacheWrite: finiteOrNull(pricing?.cacheWrite),
  };
}
