import type { TFunction, TranslationKey } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { approxEq } from "@/shared/utils";
import { isFiniteNumber } from "@/shared/utils/number";
import { modelId } from "@/shared/utils/models";
import { PRICE_LEG_IDS, PRICE_LEGS } from "@/shared/utils/pricing";
import { ceilToStep } from "@/client/components/charts/theme";
export interface CompareRow<T> {
  id: string;
  label: string;
  getNumeric: (m: T) => number | null | undefined;
  bestIs: "max" | "min";
  worstIs?: "max" | "min";
}

export type Winner = "win" | "loss";

export const rowKey = <T>(row: CompareRow<T>): string => row.id;

export const modelKeyOf = (m: ArtificialAnalysisModel, index: number) => modelId(m) || `idx-${index}`;

export function computeWinners<T>(
  rows: CompareRow<T>[],
  models: T[],
  getKey: (m: T, index: number) => string,
): Map<string, Map<string, Winner>> {
  const winners = new Map<string, Map<string, Winner>>();
  for (const row of rows) {
    const perModel = decideRowWinners(row, models, getKey);
    if (perModel) winners.set(rowKey(row), perModel);
  }
  return winners;
}

function collectNumeric<T>(
  row: CompareRow<T>,
  models: T[],
  getKey: (m: T, index: number) => string,
): { key: string; val: number }[] | null {
  const values: { key: string; val: number }[] = [];
  for (let index = 0; index < models.length; index++) {
    const val = row.getNumeric(models[index]!);
    if (typeof val === "number" && Number.isFinite(val)) values.push({ key: getKey(models[index]!, index), val });
  }
  return values.length >= 2 ? values : null;
}

function pickExtreme(values: { val: number }[], which: "max" | "min"): number {
  let extreme = values[0]!.val;
  for (let i = 1; i < values.length; i++) {
    const val = values[i]!.val;
    if (which === "min" ? val < extreme : val > extreme) extreme = val;
  }
  return extreme;
}

function decideRowWinners<T>(
  row: CompareRow<T>,
  models: T[],
  getKey: (m: T, index: number) => string,
): Map<string, Winner> | null {
  const values = collectNumeric(row, models, getKey);
  if (!values) return null;
  const best = pickExtreme(values, row.bestIs);
  if (values.every((v) => approxEq(v.val, best))) return null;
  const perModel = new Map<string, Winner>();
  for (const v of values) if (approxEq(v.val, best)) perModel.set(v.key, "win");
  if (row.worstIs) {
    const worst = pickExtreme(values, row.worstIs);
    for (const v of values) if (!perModel.has(v.key) && approxEq(v.val, worst)) perModel.set(v.key, "loss");
  }
  return perModel;
}

function nonNegative(v: number | null | undefined): number | null {
  return isFiniteNumber(v) ? Math.max(0, v) : null;
}

interface RadarRow {
  metric: string;
  values: Record<string, number | null>;
}

const percentOf = (v: number | null | undefined): number | null => (v == null ? null : Math.min(100, v * 100));

const COMPARE_METRICS: readonly {
  id: TranslationKey;
  get: (m: ArtificialAnalysisModel) => number | null;
}[] = [
  { id: "intelligence", get: (m) => nonNegative(m.intelligence_index) },
  { id: "coding", get: (m) => nonNegative(m.coding_index) },
  { id: "agentic", get: (m) => nonNegative(m.agentic_index) },
  { id: "gpqa", get: (m) => percentOf(m.benchmarks?.gpqa) },
  { id: "hle", get: (m) => percentOf(m.benchmarks?.hle) },
  { id: "scicode", get: (m) => percentOf(m.benchmarks?.scicode) },
  { id: "ifbench", get: (m) => percentOf(m.benchmarks?.ifbench) },
  { id: "benchmarkMka", get: (m) => percentOf(m.benchmarks?.mka) },
  { id: "benchmarkVials", get: (m) => percentOf(m.benchmarks?.vials) },
];

export function buildRadarData(t: TFunction, models: ArtificialAnalysisModel[]): RadarRow[] {
  const rows = COMPARE_METRICS.map(({ id, get }) => {
    const values: Record<string, number | null> = {};
    for (const model of models) {
      const key = modelId(model);
      if (!key || key in values) continue;
      const val = get(model);
      values[key] = val != null ? Number(val.toFixed(2)) : null;
    }
    return { metric: t(id), values };
  });
  return rows.filter((row) => Object.values(row.values).filter((value) => isFiniteNumber(value)).length >= 2);
}

export function radarMaxFor(rows: RadarRow[]): number {
  let peak = 100;
  for (const row of rows) {
    for (const value of Object.values(row.values)) {
      if (!isFiniteNumber(value)) continue;
      if (value > peak) peak = value;
    }
  }
  return ceilToStep(peak);
}

export function buildPriceRows(t: TFunction): CompareRow<ArtificialAnalysisModel>[] {
  return PRICE_LEG_IDS.map((id): CompareRow<ArtificialAnalysisModel> => ({
    id,
    label: t(id),
    getNumeric: (m) => (m.pricing ? PRICE_LEGS[id](m.pricing) : null),
    bestIs: "min",
    worstIs: "max",
  }));
}

export function buildMetricRows(t: TFunction): CompareRow<ArtificialAnalysisModel>[] {
  return COMPARE_METRICS.map(({ id, get }) => ({ id, label: t(id), getNumeric: get, bestIs: "max" }));
}
