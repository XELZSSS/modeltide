import type { TFunction } from "@/shared/i18n";
import { isFiniteNumber } from "./number";
import { FALLBACK_NA } from "@/shared/config/ui";

function priceDisplayPrecision(abs: number): number {
  if (abs === 0 || abs >= 0.01) return 2;
  return abs >= 0.001 ? 3 : 4;
}

const MAX_PLAIN_DOLLARS = 1e15;

function usdString(v: number): string {
  const abs = Math.abs(v);
  const precision = priceDisplayPrecision(abs);
  if (abs >= MAX_PLAIN_DOLLARS) return v < 0 ? ">-$1e15" : ">$1e15";
  const out = abs.toFixed(precision);
  if (abs > 0 && abs < 10 ** -precision) {
    const bound = (10 ** -precision).toFixed(precision);
    return v < 0 ? `>-$${bound}` : `<$${bound}`;
  }
  return `${v < 0 ? "-" : ""}$${out}`;
}

export function formatDollar(v: number | null | undefined, t?: TFunction): string {
  if (!isFiniteNumber(v)) return t?.("notAvailable") ?? FALLBACK_NA;
  return usdString(v);
}

export function formatPricePerMillion(v: number | null | undefined, t?: TFunction): string {
  if (!isFiniteNumber(v)) return formatDollar(v, t);
  return `${usdString(v)}${t ? t("perMTokens") : "/M tokens"}`;
}
