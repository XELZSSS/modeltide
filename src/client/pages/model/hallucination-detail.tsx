import { useTranslation } from "@/client/i18n";
import type { TranslationKey } from "@/shared/i18n";
import type { BenchmarkKey } from "@/shared/config";
import { formatRatio, formatScore } from "@/shared/utils";
import { useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import PartialNotice from "@/client/components/feedback/partial-notice";
import EmptyState from "@/client/components/feedback/empty-state";
import StatGrid from "@/client/components/layout/stat-grid";
import StatCard from "@/client/components/layout/stat-card";
import PageSection from "@/client/components/layout/page-section";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";
import ModelMiss from "@/client/components/feedback/model-miss";
import ModelDetailContent from "./aa-detail";
import DetailShell, { findModel } from "./detail-views";
import { useModelLookup } from "./use-model-lookup";

const OMIT_BENCHMARKS = ["omniscience"] as const satisfies readonly BenchmarkKey[];

export default function HallucinationDetail({ decodedId }: { decodedId: string }) {
  const { t } = useTranslation();
  const aaState = useSuspenseArtificialRankingsState();
  const { model, partial } = useModelLookup(findModel(aaState.items, decodedId, "id", "slug"), aaState.partial);

  if (!model) return <ModelMiss partial={partial} />;

  const total = model.omniscience_breakdown?.total;
  const score = total?.omniscience;
  const hallStats: { key: TranslationKey; value: string }[] =
    !total || score == null
      ? []
      : [
          { key: "omniscienceIndex", value: formatScore(score, t) },
          { key: "accuracy", value: formatRatio(total.accuracy, t) },
          { key: "hallucinationRate", value: formatRatio(total.hallucination_rate, t) },
          { key: "attemptRate", value: formatRatio(total.attempt_rate, t) },
        ];

  return (
    <DetailShell source="hall" title={model.name}>
      <div className={DETAIL_BLOCK_GAP}>
        {partial && <PartialNotice />}
        <PageSection title={t("omniscienceEvaluation")}>
          {hallStats.length === 0 ? (
            <EmptyState variant="plain" compact message={t("hallucinationNotScored")} />
          ) : (
            <StatGrid columns={4}>
              {hallStats.map((stat) => (
                <StatCard key={stat.key} label={t(stat.key)}>
                  {stat.value}
                </StatCard>
              ))}
            </StatGrid>
          )}
        </PageSection>
        <ModelDetailContent model={model} omitBenchmarks={OMIT_BENCHMARKS} />
      </div>
    </DetailShell>
  );
}
