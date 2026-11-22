import { Check, Plus } from "@/client/components/ui/icons";
import Button from "@/client/components/ui/button";
import RankingNameCell from "@/client/components/table/ranking-name-cell";
import { useTranslation } from "@/client/i18n";
import { cn } from "@/client/utils/cn";
import { modelId } from "@/shared/utils/models";
import { useCompareStore } from "@/client/stores";
import type { ArtificialAnalysisModel } from "@/shared/types";

interface CompareModelCellProps {
  model: ArtificialAnalysisModel;
  rank?: number | null;
  href?: string;
}

export default function CompareModelCell({ model, rank = null, href }: CompareModelCellProps) {
  const { t } = useTranslation();
  const store = useCompareStore();
  const id = modelId(model);
  const isCompared = store.compareIds.includes(id);

  const onToggle = (event: React.MouseEvent): void => {
    event.stopPropagation();
    store.toggleCompareModel(model);
  };

  return (
    <RankingNameCell
      name={model.name || model.slug}
      rank={rank}
      href={href}
      suffix={
        <Button
          variant="ghost"
          size="icon"
          aria-label={isCompared ? t("removeFromCompare") : t("addToCompare")}
          aria-pressed={isCompared}
          className={cn("shrink-0", isCompared ? "bg-surface-hover text-text-primary" : "text-text-secondary")}
          onClick={onToggle}
        >
          {isCompared ? <Check className="size-4" /> : <Plus className="size-4" />}
        </Button>
      }
    />
  );
}
