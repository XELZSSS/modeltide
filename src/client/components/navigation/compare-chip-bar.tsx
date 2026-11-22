import { useEffect, type ReactNode } from "react";
import { ArrowLeftRight, Trash2, X } from "@/client/components/ui/icons";
import Button from "@/client/components/ui/button";
import Badge from "@/client/components/ui/badge";
import { useTranslation } from "@/client/i18n";
import { useCompareStore } from "@/client/stores";
import { modelDisplayName } from "@/shared/utils/models";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { modelKeyOf } from "@/client/utils/compare-logic";

const LIMIT_NOTICE_MS = 2500;

export default function CompareChipBar({
  models,
  showCompare = false,
  leading,
  onRemove,
  onClear,
  onCompare,
}: {
  models: ArtificialAnalysisModel[];
  showCompare?: boolean;
  leading?: ReactNode;
  onRemove?: (model: ArtificialAnalysisModel) => void;
  onClear?: () => void;
  onCompare?: () => void;
}) {
  const { t } = useTranslation();
  const store = useCompareStore();
  const { exceedAt, clearExceed } = store;
  const showLimit = exceedAt != null;
  const canCompare = models.length >= 2;

  useEffect(() => {
    if (exceedAt == null) return;
    const timer = setTimeout(clearExceed, LIMIT_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [exceedAt, clearExceed]);

  if (models.length === 0) return null;
  return (
    <div className="flex ui-card flex-wrap items-center justify-between gap-3 px-3 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {leading}
        {models.map((model, index) => (
          <Badge
            key={modelKeyOf(model, index)}
            className="ui-anim-pop border-border py-1 pr-1 pl-3 ui-label text-text-primary"
          >
            <span
              className="max-w-36 font-medium break-words whitespace-normal md:truncate"
              title={modelDisplayName(model)}
            >
              {modelDisplayName(model)}
            </span>
            <button
              type="button"
              aria-label={t("removeModel", { name: modelDisplayName(model) })}
              className="group -m-1.5 flex size-10 shrink-0 items-center justify-center rounded-md text-text-secondary ui-motion focus-visible:outline-none md:size-9"
              onClick={() => onRemove?.(model)}
            >
              <span className="flex size-5 items-center justify-center rounded-full ui-motion group-focus-visible:bg-surface-hover group-focus-visible:text-text-primary group-focus-visible:ring-2 group-focus-visible:ring-ring [@media(hover:hover)]:group-hover:bg-surface-hover [@media(hover:hover)]:group-hover:text-text-primary">
                <X size={14} />
              </span>
            </button>
          </Badge>
        ))}
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <Button size="sm" variant="outline" className="flex-1 sm:flex-none" onClick={() => onClear?.()}>
          <Trash2 size={14} /> {t("clear")}
        </Button>
        {showCompare && (
          <Button
            size="sm"
            variant={canCompare ? "primary" : "outline"}
            disabled={!canCompare}
            className="flex-1 sm:flex-none"
            onClick={() => onCompare?.()}
          >
            <ArrowLeftRight size={14} /> {t("compareSelected")}
          </Button>
        )}
      </div>
      {showCompare && !canCompare && <p className="w-full ui-caption">{t("compareLimit")}</p>}
      {showLimit && (
        <p className="w-full ui-caption text-warning" role="alert">
          {t("compareLimitTwo")}
        </p>
      )}
    </div>
  );
}
