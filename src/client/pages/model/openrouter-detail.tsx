import { useTranslation } from "@/client/i18n";
import type { TranslationKey } from "@/shared/i18n";
import type { OpenRouterRankEntry } from "@/shared/types";
import {
  categoryLabel,
  formatDate,
  formatPricePerMillion,
  formatShortNumber,
  formatTokens,
  formatTrend,
  orNA,
} from "@/shared/utils";
import { PRICE_LEGS, type PriceLegId } from "@/shared/utils/pricing";
import StatGrid from "@/client/components/layout/stat-grid";
import InfoGrid from "@/client/components/layout/info-grid";
import InfoCard from "@/client/components/layout/info-card";
import InfoRow from "@/client/components/layout/info-row";
import Badge from "@/client/components/ui/badge";
import StatCard from "@/client/components/layout/stat-card";
import { trendClass } from "@/client/components/table/table-columns.ts";
import { cn } from "@/client/utils/cn";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";

const PRICE_ROW_LEGS = ["cacheHitPrice", "promptPrice", "completionPrice"] as const satisfies readonly PriceLegId[];

export default function OpenRouterDetail({ model }: { model: OpenRouterRankEntry }) {
  const { t, lang } = useTranslation();

  const showVariantBadge = !!model.variant && model.variant !== "standard" && model.variant !== "free";
  const pricing = model.pricing;

  const priceRows: [TranslationKey, number | null | undefined][] = PRICE_ROW_LEGS.map((id) => [
    id,
    pricing ? PRICE_LEGS[id](pricing) : undefined,
  ]);

  const cacheWrite = pricing ? PRICE_LEGS.cacheWritePrice(pricing) : null;

  const usageStats: [TranslationKey, string][] = [
    ["totalTokens", formatShortNumber(model.totalTokens, t("notAvailable"))],
    ["inputTokens", formatShortNumber(model.promptTokens, t("notAvailable"))],
    ["outputTokens", formatShortNumber(model.completionTokens, t("notAvailable"))],
    ["requests", formatShortNumber(model.requestCount, t("notAvailable"))],
  ];

  return (
    <div className={DETAIL_BLOCK_GAP}>
      <StatGrid columns={4}>
        {usageStats.map(([labelKey, value]) => (
          <StatCard key={labelKey} label={t(labelKey)}>
            {value}
          </StatCard>
        ))}
      </StatGrid>
      <InfoGrid>
        <InfoCard title={t("modelInfo")}>
          <InfoRow label={t("apiModelId")}>{model.id}</InfoRow>
          <InfoRow label={t("creator")}>{orNA(model.creator, t)}</InfoRow>
          <InfoRow label={t("category")}>{categoryLabel(model.category, t)}</InfoRow>
          {model.contextWindow != null && (
            <InfoRow label={t("contextWindow")}>{formatTokens(model.contextWindow, t)}</InfoRow>
          )}
          <InfoRow label={t("trend")}>
            <span className={cn(trendClass(model.change))}>{formatTrend(model.change, t)}</span>
          </InfoRow>
          {model.expiresAt && <InfoRow label={t("expiresAt")}>{formatDate(model.expiresAt, lang)}</InfoRow>}
        </InfoCard>
        <InfoCard title={t("pricing")}>
          {priceRows.map(([labelKey, value]) => (
            <InfoRow key={labelKey} label={t(labelKey)}>
              {formatPricePerMillion(value, t)}
            </InfoRow>
          ))}
          {cacheWrite != null && <InfoRow label={t("cacheWritePrice")}>{formatPricePerMillion(cacheWrite, t)}</InfoRow>}
        </InfoCard>
      </InfoGrid>
      {(showVariantBadge || model.isFree) && (
        <div className="flex flex-wrap gap-2">
          {showVariantBadge && (
            <Badge>
              <span className="min-w-0 break-words whitespace-normal md:truncate" title={model.variant ?? undefined}>
                {model.variant}
              </span>
            </Badge>
          )}
          {model.isFree && <Badge className="text-success">{t("free")}</Badge>}
        </div>
      )}
    </div>
  );
}
