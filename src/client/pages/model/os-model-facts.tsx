import { useTranslation } from "@/client/i18n";
import type { TranslationKey } from "@/shared/i18n";
import { formatDate, orNA, safeHref } from "@/shared/utils";
import { encodeModelIdPath } from "@/shared/utils/models";
import { SITE_URLS } from "@/shared/config/sites";
import { TASK_LABEL_KEYS } from "@/shared/i18n/task-labels";
import InfoCard from "@/client/components/layout/info-card";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import InfoGrid from "@/client/components/layout/info-grid";
import InfoRow from "@/client/components/layout/info-row";
import type { OpenSourceModelEntry } from "@/shared/types";

export default function OsModelFacts({ entry }: { entry: OpenSourceModelEntry }) {
  const { t, lang } = useTranslation();

  const dateRows: [TranslationKey, string | null][] = [
    ["releaseDate", entry.createdAt],
    ["lastUpdated", entry.lastModified],
  ];

  function taskText(task: string | null): string {
    if (!task) return t("notAvailable");
    const key = TASK_LABEL_KEYS[task];
    return key ? t(key) : task;
  }

  const repoHref = safeHref(`${SITE_URLS.huggingface}/${encodeModelIdPath(entry.id)}`);

  return (
    <InfoGrid>
      <InfoCard title={t("modelInfo")}>
        <InfoRow label={t("creator")}>{orNA(entry.author, t)}</InfoRow>
        <InfoRow label={t("license")}>{orNA(entry.license, t)}</InfoRow>
        <InfoRow label={t("task")}>{taskText(entry.task)}</InfoRow>
        {dateRows.map(([labelKey, value]) => (
          <InfoRow key={labelKey} label={t(labelKey)}>
            {value ? formatDate(value, lang) : t("notAvailable")}
          </InfoRow>
        ))}
      </InfoCard>
      <InfoCard title={t("repository")}>
        {repoHref ? (
          <a
            href={repoHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`ui-body break-all underline-offset-4 ui-motion ${FOCUS_RING} hoverable:hover:underline`}
          >
            {entry.id}
          </a>
        ) : (
          <span className="ui-body text-text-tertiary">{t("notAvailable")}</span>
        )}
      </InfoCard>
    </InfoGrid>
  );
}
