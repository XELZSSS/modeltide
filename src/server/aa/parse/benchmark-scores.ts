import { numCoerce } from "@/server/formats/scalars";
import { BENCHMARK_KEYS, ABSOLUTE_SCORE_BENCHMARKS, type BenchmarkKey } from "@/shared/config";
import { ratioToPercent } from "@/shared/utils";
import { benchmarkWireName } from "./benchmark-fields";
import { fieldValue, type AaRow } from "../wire";

export type RatioWarn = (field: string, value: number) => void;

export function ratioScore(field: string, raw: number | null, warn?: RatioWarn): number | null {
  const percent = ratioToPercent(raw);
  if (percent == null && raw != null) warn?.(field, raw);
  return percent;
}

export function ratioAsIs(field: string, raw: number | null, warn?: RatioWarn): number | null {
  if (raw == null) return null;
  if (raw < 0 || raw > 1) {
    warn?.(field, raw);
    return null;
  }
  return raw;
}

export function compactBenchmarks(m: AaRow, warn?: RatioWarn): Partial<Record<BenchmarkKey, number | null>> {
  const benchmarks: Partial<Record<BenchmarkKey, number | null>> = {};
  for (const key of BENCHMARK_KEYS) {
    const wire = benchmarkWireName(key);
    const raw = numCoerce(fieldValue(m, wire));
    const value = ABSOLUTE_SCORE_BENCHMARKS.has(key) ? raw : ratioAsIs(wire, raw, warn);
    if (value != null) benchmarks[key] = value;
  }
  return benchmarks;
}

function compactRatio(m: AaRow, key: BenchmarkKey, warn?: RatioWarn): number | null {
  const wire = benchmarkWireName(key);
  return ratioScore(wire, numCoerce(fieldValue(m, wire)), warn);
}

export function compactCodingIndex(m: AaRow, warn?: RatioWarn): number | null {
  const tb = compactRatio(m, "terminalbench_v2_1", warn);
  const sc = compactRatio(m, "scicode", warn);
  if (tb == null) return sc;
  if (sc == null) return tb;
  return (tb + sc) / 2;
}
