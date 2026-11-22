import { useTranslation } from "@/client/i18n";
import { formatShortNumber } from "@/shared/utils";
import OsModelFacts from "@/client/pages/model/os-model-facts";
import type { OpenSourceModelEntry } from "@/shared/types";

export default function OpenSourceExpandedRow({ model }: { model: OpenSourceModelEntry }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="ui-caption">
        {t("downloads")}: {formatShortNumber(model.downloads, t("notAvailable"))}
        <span className="mx-1.5 text-text-tertiary">·</span>
        {t("likes")}: {formatShortNumber(model.likes, t("notAvailable"))}
      </p>
      <OsModelFacts entry={model} />
    </div>
  );
}
