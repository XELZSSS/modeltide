import { isFiniteNumber } from "./number";
import type { ModelPricing } from "@/shared/types/catalog";

export type CacheRetention = "short" | "long";
export type PeakMode = "peak" | "offpeak" | "auto";

export interface CostScenario {
  dailyInputM: number;
  dailyOutputM: number;
  dailyReasoningM: number;
  cacheHitRate: number;
  cacheWriteRate: number;
  daysPerMonth: number;
  avgPromptK: number;
  cacheRetention: CacheRetention;
  peakMode: PeakMode;
  batch: boolean;
}

export interface CostEstimate {
  dailyTokensM: number;
  monthlyCost: number | null;
  blendedPrice: number | null;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const nonNeg = (v: number): number => Math.max(0, v);

export function estimateCost(pricing: ModelPricing | null | undefined, scenario: CostScenario): CostEstimate | null {
  if (pricing == null || pricing.input == null || pricing.output == null) return null;

  const hitRate = clamp01(scenario.cacheHitRate);
  const cacheHit = pricing.cacheHit;
  const cacheWrite = pricing.cacheWrite;
  const hasWriteTier = cacheWrite != null;
  const writeRate = hasWriteTier ? clamp01(Math.min(scenario.cacheWriteRate, 1 - hitRate)) : 0;
  const cached = cacheHit ?? pricing.input;
  const inputRate =
    hitRate * cached + (hasWriteTier ? writeRate * cacheWrite : 0) + (1 - hitRate - writeRate) * pricing.input;

  const dailyInputM = nonNeg(scenario.dailyInputM);
  const dailyOutputM = nonNeg(scenario.dailyOutputM) + nonNeg(scenario.dailyReasoningM);
  const dailyTokensM = dailyInputM + dailyOutputM;
  const dailyCost = dailyInputM * inputRate + dailyOutputM * pricing.output;
  const monthly = dailyCost * Math.max(1, scenario.daysPerMonth);
  return {
    dailyTokensM,
    monthlyCost: isFiniteNumber(monthly) ? monthly : null,
    blendedPrice: dailyTokensM > 0 && isFiniteNumber(dailyCost) ? dailyCost / dailyTokensM : null,
  };
}
