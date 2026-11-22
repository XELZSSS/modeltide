import { computed, toValue, type ComputedRef, type MaybeRefOrGetter } from "vue";
import type { TFunction } from "@/shared/i18n";
import type { CodingAgentEntry } from "@/shared/types";
import type { NormalizedHomeDashboard } from "@/client/api/decode/payload";
import { shortModelId } from "@/shared/utils/models";
import { formatRatio, formatShortNumber } from "@/shared/utils";

export interface HomeBarStat {
  label: string;
  valueLabel: string;
}

export interface HomeProviderStat {
  name: string;
  color: string;
  avgSpeed: number;
}

interface HomeStats {
  trendingStats: ComputedRef<HomeBarStat[]>;
  hallucinationStats: ComputedRef<HomeBarStat[]>;
  providerStats: ComputedRef<HomeProviderStat[]>;
  codingAgents: ComputedRef<CodingAgentEntry[]>;
}

export function useHomeStats(dashboardData: MaybeRefOrGetter<NormalizedHomeDashboard>, t: TFunction): HomeStats {
  const codingAgents = computed(() => toValue(dashboardData).codingAgents);

  const trendingStats = computed<HomeBarStat[]>(() =>
    toValue(dashboardData).opensource.map((model) => ({
      label: shortModelId(model.id),
      valueLabel: formatShortNumber(model.downloads, t("notAvailable")),
    })),
  );

  const hallucinationStats = computed<HomeBarStat[]>(() =>
    toValue(dashboardData).hallucinations.map((entry) => ({
      label: entry.name,
      valueLabel: formatRatio(entry.accuracy, t),
    })),
  );

  const providerStats = computed<HomeProviderStat[]>(() =>
    toValue(dashboardData).providers.map(({ name, color, avgSpeed }) => ({
      name: name ?? t("unknown"),
      color,
      avgSpeed,
    })),
  );

  return { trendingStats, hallucinationStats, providerStats, codingAgents };
}
