import { useTranslation } from "@/client/i18n";
import { formatDollar, formatDurationMs, formatPercent, formatScore, orNA } from "@/shared/utils";
import type { DecisionIndexEntry } from "@/shared/types";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";
import StatGrid from "@/client/components/layout/stat-grid";
import StatCard from "@/client/components/layout/stat-card";
import InfoGrid from "@/client/components/layout/info-grid";
import InfoCard from "@/client/components/layout/info-card";
import InfoRow from "@/client/components/layout/info-row";

export default function DecisionFacts({ entry }: { entry: DecisionIndexEntry }) {
  const { t } = useTranslation();

  return (
    <div className={DETAIL_BLOCK_GAP}>
      <StatGrid columns={2}>
        <StatCard label={t("decisionIndex")}>{formatScore(entry.index, t)}</StatCard>
        <StatCard label={t("costPerTask")}>{formatDollar(entry.costPerTaskUsd, t)}</StatCard>
      </StatGrid>
      <InfoGrid>
        <InfoCard title={t("modelInfo")}>
          <InfoRow label={t("creator")}>{orNA(entry.creator, t)}</InfoRow>
          <InfoRow label={t("kind")}>{t(entry.kind === "decisionModel" ? "kindDecisionModel" : "kindLlm")}</InfoRow>
          <InfoRow label={t("contestantId")}>{entry.id}</InfoRow>
          <InfoRow label={t("timePerTask")}>{formatDurationMs(entry.timePerTaskMs, t)}</InfoRow>
          <InfoRow label={t("accuracyIndex")}>{formatScore(entry.accuracyIndex, t)}</InfoRow>
          <InfoRow label={t("brier")}>{formatScore(entry.brier, t)}</InfoRow>
          <InfoRow label={t("host")}>{orNA(entry.host, t)}</InfoRow>
        </InfoCard>
        <InfoCard title={t("evalAccuracy")}>
          <InfoRow label={t("omniscienceAccuracy")}>{formatPercent(entry.scores.omniscienceAccuracy, t)}</InfoRow>
          <InfoRow label={t("nonHallucinationRate")}>
            {formatPercent(entry.scores.omniscienceNonHallucinationRate, t)}
          </InfoRow>
          <InfoRow label={t("hleAccuracy")}>{formatPercent(entry.scores.hleAccuracy, t)}</InfoRow>
          <InfoRow label={t("hleNonHallucination")}>{formatPercent(entry.scores.hleNonHallucinationRate, t)}</InfoRow>
          <InfoRow label={t("when2call")}>{formatPercent(entry.scores.when2callAccuracy, t)}</InfoRow>
          <InfoRow label={t("evalsafeOnet")}>{formatPercent(entry.scores.evalsafeOnetAccuracy, t)}</InfoRow>
          <InfoRow label={t("documentDecision")}>{formatPercent(entry.scores.documentDecisionAllPassRate, t)}</InfoRow>
          <InfoRow label={t("invariance")}>{formatPercent(entry.scores.invarianceAllPassRate, t)}</InfoRow>
          <InfoRow label={t("invarianceSymmetry")}>{formatPercent(entry.scores.invarianceSymmetry, t)}</InfoRow>
        </InfoCard>
        <InfoCard title={t("decisionScores")}>
          <InfoRow label={t("omniscience")}>{formatPercent(entry.scores.omniscienceDecisionScore, t)}</InfoRow>
          <InfoRow label={t("hle")}>{formatPercent(entry.scores.hleDecisionScore, t)}</InfoRow>
          <InfoRow label={t("when2call")}>{formatPercent(entry.scores.when2callDecisionScore, t)}</InfoRow>
          <InfoRow label={t("evalsafeOnet")}>{formatPercent(entry.scores.evalsafeOnetDecisionScore, t)}</InfoRow>
          <InfoRow label={t("documentDecision")}>
            {formatPercent(entry.scores.documentDecisionDecisionScore, t)}
          </InfoRow>
        </InfoCard>
      </InfoGrid>
    </div>
  );
}
