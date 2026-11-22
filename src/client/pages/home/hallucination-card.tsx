import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import { useTranslation } from "@/client/i18n";
import EmptyState from "@/client/components/feedback/empty-state";
import RankedListRows from "./ranked-list-rows";
import type { HomeBarStat } from "./use-home-stats";

interface HallucinationCardProps {
  rows: HomeBarStat[];
}

export default function HallucinationCard({ rows }: HallucinationCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={t("hallucinationStats")} subtitle={t("hallucinationSource")} />
        {rows.length === 0 ? (
          <EmptyState variant="plain" compact className="min-h-50" message={t("notAvailable")} />
        ) : (
          <RankedListRows rows={rows} />
        )}
      </CardContent>
    </Card>
  );
}
