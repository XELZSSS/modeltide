import { useTranslation } from "@/client/i18n";
import type { ModelPricing } from "@/shared/types/catalog";
import type { EffectivePricing } from "@/shared/utils/pricing";
import { formatPricePerMillion } from "@/shared/utils/money";
import InfoCard from "@/client/components/layout/info-card";
import InfoRow from "@/client/components/layout/info-row";
import { useCostStore } from "@/client/stores";
import { estimateCost } from "@/shared/utils/cost";
import { PRICE_LEGS, resolveEffectivePricing } from "@/shared/utils/pricing";
import { parseCostFields } from "@/shared/scenario";

interface PricingCardProps {
  pricing: ModelPricing | EffectivePricing | null | undefined;
  showBlended?: boolean;
}

export default function PricingCard({ pricing, showBlended = false }: PricingCardProps) {
  const { t } = useTranslation();
  const values = useCostStore((state) => state.values);
  const effective = resolveEffectivePricing(pricing);
  const blended = estimateCost(effective, parseCostFields(values))?.blendedPrice ?? null;
  const cacheWrite = PRICE_LEGS.cacheWritePrice(effective);

  return (
    <InfoCard title={t("pricing")}>
      <InfoRow label={t("promptPrice")}>{formatPricePerMillion(effective.input, t)}</InfoRow>
      <InfoRow label={t("completionPrice")}>{formatPricePerMillion(effective.output, t)}</InfoRow>
      <InfoRow label={t("cacheHitPrice")}>{formatPricePerMillion(effective.cacheHit, t)}</InfoRow>
      {cacheWrite != null && <InfoRow label={t("cacheWritePrice")}>{formatPricePerMillion(cacheWrite, t)}</InfoRow>}
      {showBlended && <InfoRow label={t("blendedPrice")}>{formatPricePerMillion(blended, t)}</InfoRow>}
    </InfoCard>
  );
}
