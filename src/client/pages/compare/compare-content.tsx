import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslation } from "@/client/i18n";
import EmptyState from "@/client/components/feedback/empty-state";
import { useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import { useCompareStore } from "@/client/stores";
import { useCompareModels, usePruneCompareIds } from "@/client/hooks/use-compare-models";
import { navigate } from "@/client/router/navigation";
import SafeLink from "@/client/components/ui/safe-link";
import { buttonVariants } from "@/client/components/ui/button-variants";
import PartialNotice from "@/client/components/feedback/partial-notice";
import type { ArtificialAnalysisModel } from "@/shared/types";
import CompareChipBar from "@/client/components/navigation/compare-chip-bar";

const PRUNE_NOTICE_MS = 8000;

interface CompareContentProps {
  backTo: string;
  children?: (models: ArtificialAnalysisModel[]) => ReactNode;
}

export default function CompareContent({ backTo, children }: CompareContentProps) {
  const { t } = useTranslation();
  const state = useSuspenseArtificialRankingsState();
  const models = useCompareModels(state.items);
  const [pruned, setPruned] = useState(false);
  const pruneTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (pruneTimer.current !== null) clearTimeout(pruneTimer.current);
    },
    [],
  );

  usePruneCompareIds(
    state.items,
    () => {
      setPruned(true);
      if (pruneTimer.current !== null) clearTimeout(pruneTimer.current);
      pruneTimer.current = setTimeout(() => {
        setPruned(false);
        pruneTimer.current = null;
      }, PRUNE_NOTICE_MS);
    },
    state.partial,
  );

  const clearAndBack = (): void => {
    useCompareStore.getState().clearCompare();
    navigate(backTo, true);
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {state.partial && <PartialNotice />}
      <CompareChipBar
        models={models}
        onRemove={(model) => useCompareStore.getState().removeCompareModel(model)}
        onClear={clearAndBack}
      />
      {models.length < 2 && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <EmptyState message={t("compareLimit")} compact />
          <SafeLink href={backTo} className={buttonVariants({ variant: "primary", size: "sm" })}>
            {t("pickModels")}
          </SafeLink>
        </div>
      )}
      {pruned && <output className="block ui-caption">{t("compareStale")}</output>}
      {models.length >= 2 && children?.(models)}
    </div>
  );
}
