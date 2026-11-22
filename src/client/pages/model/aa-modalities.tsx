import { useTranslation } from "@/client/i18n";
import type { TranslationKey } from "@/shared/i18n";
import type { ModalityKey } from "@/shared/config";
import type { ArtificialAnalysisModel } from "@/shared/types";
import Badge from "@/client/components/ui/badge";
import PageSection from "@/client/components/layout/page-section";

const MODALITY_STYLES: Record<ModalityKey, { className: string; labelKey: TranslationKey }> = {
  text: { className: "text-text-primary", labelKey: "modalityText" },
  image: { className: "text-info", labelKey: "modalityImage" },
  speech: { className: "text-success", labelKey: "modalitySpeech" },
  video: { className: "text-warning", labelKey: "modalityVideo" },
};

export default function AaModalities({ model }: { model: ArtificialAnalysisModel }) {
  const { t } = useTranslation();
  const inputModalities = model.modalities.in;
  const outputModalities = model.modalities.out;

  return (
    <PageSection title={t("modalities")}>
      <div className="flex flex-col gap-4 sm:flex-row sm:gap-6">
        <div className="min-w-0">
          <div className="mb-2 ui-caption font-medium">{t("inputModality")}</div>
          <div className="flex flex-wrap gap-2">
            {inputModalities.map((key) => (
              <Badge key={key} className={MODALITY_STYLES[key].className}>
                {t(MODALITY_STYLES[key].labelKey)}
              </Badge>
            ))}
          </div>
        </div>
        <div className="min-w-0">
          <div className="mb-2 ui-caption font-medium">{t("outputModality")}</div>
          <div className="flex flex-wrap gap-2">
            {outputModalities.map((key) => (
              <Badge key={key} className={MODALITY_STYLES[key].className}>
                {t(MODALITY_STYLES[key].labelKey)}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </PageSection>
  );
}
