import { useMemo } from "react";
import type { TFunction, TranslationKey } from "@/shared/i18n";
import type { CodingAgentEntry } from "@/shared/types";
import type { NormalizedHomeDashboard } from "@/client/api/payload";
import { baseModelName, shortModelId } from "@/shared/utils/models";
import { formatIndex, formatPercent, formatRatio, formatScore, formatShortNumber } from "@/shared/utils";
import { localeOf } from "@/shared/config/ui";

export interface HomeBarStat {
  label: string;
  valueLabel: string;
}

export interface HomeProviderStat {
  name: string;
  color: string;
  avgSpeed: number;
}

interface HomeKpi {
  label: string;
  value: string;
  detail: string;
}

interface HomeStats {
  trendingStats: HomeBarStat[];
  hallucinationStats: HomeBarStat[];
  providerStats: HomeProviderStat[];
  codingAgents: CodingAgentEntry[];
  codingRows: HomeBarStat[];
  usageRows: HomeBarStat[];
  decisionRows: HomeBarStat[];
  statusLine: string;
  kpis: HomeKpi[];
}

interface HomeStatsOptions {
  updatedAt: number;
  lang: string;
}

const CLOCK_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

function clockFormatter(lang: string): Intl.DateTimeFormat {
  let formatter = CLOCK_FORMATTERS.get(lang);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(localeOf(lang), { hour: "2-digit", minute: "2-digit" });
    CLOCK_FORMATTERS.set(lang, formatter);
  }
  return formatter;
}

function kpiOf<T>(
  t: TFunction,
  labelKey: TranslationKey,
  row: T | undefined,
  valueOf: (row: T) => string,
  detailOf: (row: T) => string,
): HomeKpi {
  if (row === undefined) return { label: t(labelKey), value: t("notAvailable"), detail: "" };
  return { label: t(labelKey), value: valueOf(row), detail: detailOf(row) };
}

function barStats<T>(rows: readonly T[], labelOf: (row: T) => string, valueOf: (row: T) => string): HomeBarStat[] {
  return rows.map((row) => ({ label: labelOf(row), valueLabel: valueOf(row) }));
}

export function computeHomeStats(
  dashboardData: NormalizedHomeDashboard,
  t: TFunction,
  opts: HomeStatsOptions,
): HomeStats {
  const { updatedAt, lang } = opts;

  const trendingStats = barStats(
    dashboardData.opensource,
    (model) => shortModelId(model.id),
    (model) => formatShortNumber(model.downloads, t("notAvailable")),
  );

  const hallucinationStats = barStats(
    dashboardData.hallucinations,
    (entry) => entry.name,
    (entry) => formatRatio(entry.accuracy, t),
  );

  const providerStats = dashboardData.providers.map(({ name, color, avgSpeed }) => ({
    name: name ?? t("unknown"),
    color,
    avgSpeed,
  }));

  const codingRows = barStats(
    dashboardData.coding,
    (point) => shortModelId(point.name) || point.id,
    (point) => formatPercent(point.score, t),
  );

  const usageRows = barStats(
    dashboardData.usage,
    (point) => shortModelId(point.name) || point.id,
    (point) => formatShortNumber(point.totalTokens, t("notAvailable")),
  );

  const decisionRows = barStats(
    dashboardData.decision,
    (point) => point.name,
    (point) => formatScore(point.index, t),
  );

  const clock = clockFormatter(lang);
  const health = dashboardData.partial ? t("dataPartial") : t("dataComplete");
  const statusLine = `${t("lastUpdated")} ${clock.format(updatedAt)} · ${health}`;

  const kpis: HomeKpi[] = [
    kpiOf(
      t,
      "intelligenceIndex",
      dashboardData.intelligence[0],
      (row) => formatIndex(row.score),
      (row) => baseModelName(row.name),
    ),
    kpiOf(
      t,
      "hallucinationStats",
      hallucinationStats[0],
      (row) => row.valueLabel,
      (row) => baseModelName(row.label),
    ),
    kpiOf(
      t,
      "providerSpeed",
      providerStats[0],
      (row) => `${formatIndex(row.avgSpeed)} ${t("tokensPerSecond")}`,
      (row) => row.name,
    ),
    kpiOf(
      t,
      "cursorBenchRankings",
      dashboardData.coding[0],
      (row) => formatPercent(row.score, t),
      (row) => shortModelId(row.name) || row.id,
    ),
    kpiOf(
      t,
      "usageRankings",
      dashboardData.usage[0],
      (row) => formatShortNumber(row.totalTokens, t("notAvailable")),
      (row) => shortModelId(row.name) || row.id,
    ),
    kpiOf(
      t,
      "downloads",
      trendingStats[0],
      (row) => row.valueLabel,
      (row) => row.label,
    ),
    kpiOf(
      t,
      "decisionIndex",
      decisionRows[0],
      (row) => row.valueLabel,
      (row) => baseModelName(row.label),
    ),
    kpiOf(
      t,
      "codingAgents",
      dashboardData.codingAgents[0],
      (row) => String(Math.round(row.score)),
      (row) => row.agent,
    ),
  ];

  return {
    trendingStats,
    hallucinationStats,
    providerStats,
    codingAgents: dashboardData.codingAgents,
    codingRows,
    usageRows,
    decisionRows,
    statusLine,
    kpis,
  };
}

export function useHomeStats(dashboardData: NormalizedHomeDashboard, t: TFunction, opts: HomeStatsOptions): HomeStats {
  const { updatedAt, lang } = opts;
  return useMemo(() => computeHomeStats(dashboardData, t, { updatedAt, lang }), [dashboardData, t, updatedAt, lang]);
}
