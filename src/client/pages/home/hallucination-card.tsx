import { useTranslation } from "@/client/i18n";
import RankedListRows from "./ranked-list-rows";
import HomeCard from "./home-card";
import type { HomeBarStat } from "./use-home-stats";

interface HallucinationCardProps {
  rows: HomeBarStat[];
}

export default function HallucinationCard({ rows }: HallucinationCardProps) {
  const { t } = useTranslation();

  return (
    <HomeCard title={t("hallucinationStats")} subtitle={t("hallucinationSource")} empty={rows.length === 0}>
      <RankedListRows rows={rows} />
    </HomeCard>
  );
}
