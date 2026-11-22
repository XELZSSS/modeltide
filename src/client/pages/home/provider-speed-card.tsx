import { useMemo } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import LabeledDot from "@/client/components/ui/labeled-dot";
import { useTranslation } from "@/client/i18n";
import { formatSpeed } from "@/shared/utils";
import EmptyState from "@/client/components/feedback/empty-state";
import RankedListRows from "./ranked-list-rows";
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
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("providerSpeed")} subtitle={t("artificialSource")} />
        {providerStats.length === 0 ? (
          <EmptyState variant="plain" compact className="min-h-50" message={t("notAvailable")} />
        ) : (
          <RankedListRows
            rows={rankedProviders}
            renderLabel={(row) => (
              <LabeledDot color={row.color} className="flex-1" title={row.label}>
                {row.label}
              </LabeledDot>
            )}
          />
        )}
      </CardContent>
    </Card>
  );
}
