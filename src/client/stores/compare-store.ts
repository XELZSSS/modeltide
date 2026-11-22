import { createStore } from "@/client/utils/store";
import type { ArtificialAnalysisModel } from "@/shared/types";
import { STORAGE_KEYS } from "@/shared/config";
import { modelId } from "@/shared/utils/models";
import { loadPersistedState, persistState, syncStorageEvents } from "./storage";

const MAX_COMPARE = 2;
const COMPARE_STORE_VERSION = 0;

interface CompareState {
  compareIds: string[];
  exceedAt: number | null;
  toggleCompareModel: (model: ArtificialAnalysisModel) => boolean;
  removeCompareModel: (model: { id?: string; slug?: string }) => void;
  pruneCompare: (validIds: ReadonlySet<string>) => string[];
  clearCompare: () => void;
  clearExceed: () => void;
}

function cleanIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((v): v is string => typeof v === "string" && v.trim().length > 0))].slice(
    0,
    MAX_COMPARE,
  );
}

function readCompareIds(): string[] {
  const stored = loadPersistedState<{ compareIds?: unknown }>("session", STORAGE_KEYS.compare, COMPARE_STORE_VERSION);
  return cleanIds(stored.compareIds);
}

export const useCompareStore = createStore<CompareState>((set, get) => ({
  compareIds: readCompareIds(),
  exceedAt: null,
  toggleCompareModel: (model) => {
    const key = modelId(model);
    if (!key) return false;
    const ids = get().compareIds;
    if (ids.includes(key)) {
      set({ compareIds: ids.filter((id) => id !== key) });
      return true;
    }
    if (ids.length >= MAX_COMPARE) {
      set({ exceedAt: Date.now() });
      return false;
    }
    set({ compareIds: [...ids, key] });
    return true;
  },
  removeCompareModel: (model) => {
    const key = modelId(model);
    if (!key) return;
    set({ compareIds: get().compareIds.filter((id) => id !== key) });
  },
  pruneCompare: (validIds) => {
    const ids = get().compareIds;
    const kept = ids.filter((id) => validIds.has(id));
    if (kept.length !== ids.length) set({ compareIds: kept });
    return ids.filter((id) => !validIds.has(id));
  },
  clearCompare: () => set({ compareIds: [] }),
  clearExceed: () => set({ exceedAt: null }),
}));

let compareSyncStarted = false;

export function initCompareStorageSync(): void {
  if (compareSyncStarted) return;
  compareSyncStarted = true;
  persistState<CompareState>(
    (listener) =>
      useCompareStore.subscribe((state) => {
        listener(state);
      }),
    () => useCompareStore.getState(),
    {
      kind: "session",
      key: STORAGE_KEYS.compare,
      version: COMPARE_STORE_VERSION,
      snapshot: (store) => ({ compareIds: store.compareIds }),
    },
  );
  syncStorageEvents<CompareState>({
    key: STORAGE_KEYS.compare,
    version: COMPARE_STORE_VERSION,
    read: () => useCompareStore.getState(),
    apply: (state, persisted) => {
      const ids = cleanIds((persisted as { compareIds?: unknown } | undefined)?.compareIds);
      if (ids.join("\0") !== state.compareIds.join("\0")) useCompareStore.setState({ compareIds: ids });
    },
  });
}
