import type { CacheRetention, CostScenario, PeakMode } from "./utils/cost";

export type CostFieldId =
  | "dailyInput"
  | "dailyOutput"
  | "dailyReasoning"
  | "avgPrompt"
  | "cacheRetention"
  | "cacheHitRate"
  | "cacheWriteRate"
  | "peakMode"
  | "batchMode"
  | "daysPerMonth";

export type CostFieldValues = Record<CostFieldId, string>;

export const DEFAULT_COST_FIELDS: CostFieldValues = {
  dailyInput: "2",
  dailyOutput: "1",
  dailyReasoning: "2",
  avgPrompt: "64",
  cacheRetention: "short",
  cacheHitRate: "50",
  cacheWriteRate: "5",
  peakMode: "peak",
  batchMode: "standard",
  daysPerMonth: "22",
};

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const COST_FIELD_DECIMAL_RE = /^(?:\d+(?:\.\d*)?|\.\d+)$/;
export const isCostFieldInput = (value: string): boolean => {
  const trimmed = value.trim();
  return trimmed === "" || COST_FIELD_DECIMAL_RE.test(trimmed);
};

function fieldNumber(raw: string, id: CostFieldId): number {
  const fallback = Number(DEFAULT_COST_FIELDS[id]);
  const text = raw.trim();
  if (!text || !COST_FIELD_DECIMAL_RE.test(text)) return fallback;
  const value = Number(text);
  return Number.isFinite(value) ? value : fallback;
}

export type { CacheRetention, PeakMode };

// Provider pricing scenarios only apply to the vendors that actually offer them; the estimator
// form hides fields none of the compared models' creators support, so an option is never shown
// inert for the current selection. Creators are normalised (trimmed, lowercased) names.
export function costFieldApplies(id: CostFieldId, creators: ReadonlySet<string>): boolean {
  switch (id) {
    case "avgPrompt":
      return creators.has("openai");
    case "cacheRetention":
      return creators.has("anthropic") || creators.has("openai");
    case "peakMode":
      return creators.has("deepseek");
    case "batchMode":
      return creators.has("anthropic") || creators.has("openai") || creators.has("google");
    default:
      return true;
  }
}

export function parseCostFields(values: CostFieldValues): CostScenario {
  return {
    dailyInputM: Math.max(0, fieldNumber(values.dailyInput, "dailyInput")),
    dailyOutputM: Math.max(0, fieldNumber(values.dailyOutput, "dailyOutput")),
    dailyReasoningM: Math.max(0, fieldNumber(values.dailyReasoning, "dailyReasoning")),
    cacheHitRate: clamp(fieldNumber(values.cacheHitRate, "cacheHitRate"), 0, 100) / 100,
    cacheWriteRate: clamp(fieldNumber(values.cacheWriteRate, "cacheWriteRate"), 0, 100) / 100,
    daysPerMonth: Math.max(1, fieldNumber(values.daysPerMonth, "daysPerMonth")),
    avgPromptK: Math.max(0, fieldNumber(values.avgPrompt, "avgPrompt")),
    cacheRetention: values.cacheRetention === "long" ? "long" : "short",
    peakMode: values.peakMode === "offpeak" || values.peakMode === "auto" ? values.peakMode : "peak",
    batch: values.batchMode === "batch",
  };
}
