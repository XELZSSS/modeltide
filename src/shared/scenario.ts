import type { CostScenario } from "./utils/cost";

export type CostFieldId =
  | "dailyInput"
  | "dailyOutput"
  | "dailyReasoning"
  | "cacheHitRate"
  | "cacheWriteRate"
  | "daysPerMonth";

export type CostFieldValues = Record<CostFieldId, string>;

export const DEFAULT_COST_FIELDS: CostFieldValues = {
  dailyInput: "2",
  dailyOutput: "1",
  dailyReasoning: "2",
  cacheHitRate: "50",
  cacheWriteRate: "5",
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

export function parseCostFields(values: CostFieldValues): CostScenario {
  return {
    dailyInputM: Math.max(0, fieldNumber(values.dailyInput, "dailyInput")),
    dailyOutputM: Math.max(0, fieldNumber(values.dailyOutput, "dailyOutput")),
    dailyReasoningM: Math.max(0, fieldNumber(values.dailyReasoning, "dailyReasoning")),
    cacheHitRate: clamp(fieldNumber(values.cacheHitRate, "cacheHitRate"), 0, 100) / 100,
    cacheWriteRate: clamp(fieldNumber(values.cacheWriteRate, "cacheWriteRate"), 0, 100) / 100,
    daysPerMonth: Math.max(1, fieldNumber(values.daysPerMonth, "daysPerMonth")),
  };
}
