import { useTranslation } from "@/client/i18n";
import type { TranslationKey } from "@/shared/i18n";
import type { ArtificialAnalysisModel } from "@/shared/types";
import type { BenchmarkKey } from "@/shared/config";
import {
  benchmarkLabel,
  formatBoolean,
  formatDate,
  formatDollar,
  formatDurationMs,
  formatScore,
  formatSpeed,
  formatTokens,
  orNA,
  titleCase,
} from "@/shared/utils";
import { getOutputSpeed } from "@/shared/utils/models";
import StatGrid from "@/client/components/layout/stat-grid";
import InfoGrid from "@/client/components/layout/info-grid";
import InfoCard from "@/client/components/layout/info-card";
import InfoRow from "@/client/components/layout/info-row";
import StatCard from "@/client/components/layout/stat-card";
import AaModalities from "./aa-modalities";
import AaBenchmarks from "./aa-benchmarks";
import PricingCard from "./pricing-card";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";

interface AaDetailProps {
  model: ArtificialAnalysisModel;
  showBenchmarks?: boolean;
  omitBenchmarks?: readonly BenchmarkKey[];
}

export default function AaDetail({ model, showBenchmarks = true, omitBenchmarks = [] }: AaDetailProps) {
  const { t, lang } = useTranslation();

  const speed = getOutputSpeed(model);
  const speedText = speed == null ? t("notAvailable") : `${formatSpeed(speed, t)} ${t("tokensPerSecond")}`;

  const scoreStats: [TranslationKey, string][] = [
    ["intelligenceIndex", formatScore(model.intelligence_index, t)],
    ["coding", formatScore(model.coding_index, t)],
    ["agentic", formatScore(model.agentic_index, t)],
    ["outputSpeed", speedText],
  ];

  return (
    <div className={DETAIL_BLOCK_GAP}>
      <StatGrid columns={4}>
        {scoreStats.map(([labelKey, value]) => (
          <StatCard key={labelKey} label={t(labelKey)}>
            {value}
          </StatCard>
        ))}
      </StatGrid>
      <InfoGrid>
        <InfoCard title={t("modelInfo")}>
          <InfoRow label={t("creator")}>{orNA(model.model_creators?.name, t)}</InfoRow>
          <InfoRow label={t("releaseDate")}>
            {model.release_date ? formatDate(model.release_date, lang) : t("notAvailable")}
          </InfoRow>
          <InfoRow label={t("openWeights")}>{formatBoolean(model.is_open_weights, t)}</InfoRow>
          <InfoRow label={t("reasoning")}>{formatBoolean(model.is_reasoning, t)}</InfoRow>
          {model.parameters != null && <InfoRow label={t("parameters")}>{formatTokens(model.parameters, t)}</InfoRow>}
          {model.size_class && <InfoRow label={t("sizeClass")}>{titleCase(model.size_class)}</InfoRow>}
          {model.context_window_tokens != null && (
            <InfoRow label={t("contextWindow")}>{formatTokens(model.context_window_tokens, t)}</InfoRow>
          )}
          {model.cost_per_task_usd != null && (
            <InfoRow label={t("costPerTask")}>{formatDollar(model.cost_per_task_usd, t)}</InfoRow>
          )}
          {model.price_class && <InfoRow label={t("priceClass")}>{titleCase(model.price_class)}</InfoRow>}
          {model.evaluation_costs.length > 0 && (
            <InfoRow label={t("weightedCostPerTask")}>
              <span className="flex flex-col items-end gap-0.5">
                {model.evaluation_costs.map((entry) => (
                  <span key={entry.slug} className="whitespace-nowrap">
                    {benchmarkLabel(entry.slug, t)}: {formatDollar(entry.weightedCostPerTask, t)}
                  </span>
                ))}
              </span>
            </InfoRow>
          )}
          {model.time_per_task_s != null && (
            <InfoRow label={t("timePerTask")}>{formatDurationMs(model.time_per_task_s * 1000, t)}</InfoRow>
          )}
          {model.speed?.time_to_first_token != null && (
            <InfoRow label={t("timeToFirstToken")}>
              {formatDurationMs(model.speed.time_to_first_token * 1000, t)}
            </InfoRow>
          )}
          {model.speed?.time_to_first_answer_token != null && (
            <InfoRow label={t("timeToFirstAnswerToken")}>
              {formatDurationMs(model.speed.time_to_first_answer_token * 1000, t)}
            </InfoRow>
          )}
          <InfoRow label={t("slug")}>{model.slug}</InfoRow>
        </InfoCard>
        <PricingCard pricing={model.pricing} showBlended />
      </InfoGrid>
      {showBenchmarks && <AaBenchmarks model={model} omit={omitBenchmarks} />}
      <AaModalities model={model} />
    </div>
  );
}
