import { beforeEach, describe, expect, it, vi } from "vitest";
import { aaModel } from "@/test/fixtures";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { useCompareStore } from "./compare-store";
import { useSearchStore } from "./search-store";
import { shouldPrune } from "../hooks/use-compare-models";

const MAX_ROUTES = 32;

const catalogue = (...ids: string[]): ArtificialAnalysisModel[] => ids.map((id) => aaModel({ id, slug: id }));

function prune(models: readonly ArtificialAnalysisModel[], partial: boolean, onPruned: (ids: string[]) => void): void {
  const validIds = new Set(models.map((model) => model.id || model.slug));
  if (!shouldPrune(validIds, partial)) return;
  const removed = useCompareStore.getState().pruneCompare(validIds);
  if (removed.length > 0) onPruned(removed);
}

describe("search-store", () => {
  describe("useSearchStore", () => {
    beforeEach(() => {
      useSearchStore.setState({ terms: {} });
    });

    it("remembers a term per route", () => {
      useSearchStore.getState().setTerm("/models", "claude opus 5.5");
      useSearchStore.getState().setTerm("/news", "deepseek v4");
      expect(useSearchStore.getState().terms).toEqual({ "/models": "claude opus 5.5", "/news": "deepseek v4" });
    });

    it("caps the record at thirty-two routes and evicts the least recently used one", () => {
      for (let i = 0; i < MAX_ROUTES; i++) useSearchStore.getState().setTerm(`/r${i}`, `t${i}`);

      useSearchStore.getState().setTerm("/r0", "again");
      useSearchStore.getState().setTerm("/new", "fresh");

      const terms = useSearchStore.getState().terms;
      expect(Object.keys(terms)).toHaveLength(MAX_ROUTES);
      expect(terms["/r0"]).toBe("again");
      expect(terms["/r1"]).toBeUndefined();
      expect(terms["/new"]).toBe("fresh");
    });
  });
});

describe("use-compare-models", () => {
  describe("pruneCompare", () => {
    beforeEach(() => {
      useCompareStore.setState({ compareIds: [], exceedAt: null });
    });

    it("waits for a usable catalogue before dropping anything", () => {
      useCompareStore.setState({ compareIds: ["a", "b"] });
      const onPruned = vi.fn();

      prune([], false, onPruned);
      expect(useCompareStore.getState().compareIds).toEqual(["a", "b"]);

      prune(catalogue("a"), true, onPruned);
      expect(useCompareStore.getState().compareIds).toEqual(["a", "b"]);
      expect(onPruned).not.toHaveBeenCalled();
    });

    it("drops ids the loaded catalogue no longer contains", () => {
      useCompareStore.setState({ compareIds: ["a", "gone"] });
      const onPruned = vi.fn();

      prune(catalogue("a", "b"), false, onPruned);
      expect(useCompareStore.getState().compareIds).toEqual(["a"]);
      expect(onPruned).toHaveBeenCalledWith(["gone"]);

      onPruned.mockClear();
      prune(catalogue("a", "b"), false, onPruned);
      expect(useCompareStore.getState().compareIds).toEqual(["a"]);
      expect(onPruned).not.toHaveBeenCalled();
    });
  });
});
