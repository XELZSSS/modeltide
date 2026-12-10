import { useMemo } from "react";
import { LabeledDot } from "@/client/components/ui/dot";
import { useTranslation } from "@/client/i18n";
import { formatSpeed } from "@/shared/utils";
import RankedListRows from "./ranked-list-rows";
import HomeCard from "./home-card";
import type { HomeProviderStat } from "./use-home-stats";

interface ProviderSpeedCardProps {
  providerStats: HomeProviderStat[];
}

export default function ProviderSpeedCard({ providerStats }: ProviderSpeedCardProps) {
  const { t } = useTranslation();

  const rankedProviders = useMemo(
    () =>
      providerStats.map((p) => ({
        label: p.name,
        valueLabel: `${formatSpeed(p.avgSpeed, t)} ${t("tokensPerSecond")}`,
        color: p.color,
      })),
    [providerStats, t],
  );

  return (
    <HomeCard title={t("providerSpeed")} subtitle={t("artificialSource")} empty={providerStats.length === 0}>
      <RankedListRows
        rows={rankedProviders}
        renderLabel={(row) => (
          <LabeledDot color={row.color} className="flex-1" title={row.label}>
            {row.label}
          </LabeledDot>
        )}
      />
    </HomeCard>
  );
}
