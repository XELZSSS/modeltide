import { useEffect, useMemo, useRef } from "react";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { modelId } from "@/shared/utils/models";
import { useCompareStore } from "@/client/stores/compare-store";

type Getter<T> = T | (() => T);

function valueOf<T>(v: Getter<T>): T {
  return typeof v === "function" ? (v as () => T)() : v;
}

export function useCompareModels(rankings: Getter<ArtificialAnalysisModel[]>): ArtificialAnalysisModel[] {
  const compareIds = useCompareStore((state) => state.compareIds);
  const rows = valueOf(rankings);
  const rankingMap = useMemo(() => {
    const map = new Map<string, ArtificialAnalysisModel>();
    for (const model of rows) {
      const id = modelId(model);
      if (id) map.set(id, model);
    }
    return map;
  }, [rows]);
  return useMemo(
    () => compareIds.map((id) => rankingMap.get(id)).filter((model): model is ArtificialAnalysisModel => model != null),
    [compareIds, rankingMap],
  );
}

export function shouldPrune(validIds: ReadonlySet<string>, partial: boolean): boolean {
  return validIds.size > 0 && !partial;
}

export function usePruneCompareIds(
  models: Getter<ArtificialAnalysisModel[]>,
  onPruned?: (removed: string[]) => void,
  isPartial?: Getter<boolean>,
): void {
  const rows = valueOf(models);
  const partial = valueOf(isPartial) === true;
  const validIds = useMemo(() => new Set(rows.map(modelId).filter(Boolean)), [rows]);
  const onPrunedRef = useRef(onPruned);

  useEffect(() => {
    onPrunedRef.current = onPruned;
  });

  useEffect(() => {
    if (!shouldPrune(validIds, partial)) return;
    const removed = useCompareStore.getState().pruneCompare(validIds);
    if (removed.length > 0) onPrunedRef.current?.(removed);
  }, [validIds, partial]);
}
