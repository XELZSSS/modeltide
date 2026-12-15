import { createStore } from "@/client/utils/store";
import { STORAGE_KEYS } from "@/shared/config";
import { DEFAULT_COST_FIELDS, type CostFieldId } from "@/shared/scenario";
import { initStoreSync, loadPersistedState } from "./storage";

const COST_STORE_VERSION = 1;

const COST_FIELD_IDS = Object.keys(DEFAULT_COST_FIELDS) as CostFieldId[];

type CostValues = Record<CostFieldId, string>;

interface CostState {
  values: CostValues;
  setField: (id: CostFieldId, value: string) => void;
}

function cleanValues(raw: unknown): CostValues {
  const persisted = (raw ?? {}) as Partial<Record<CostFieldId, unknown>>;
  const values = { ...DEFAULT_COST_FIELDS };
  for (const id of COST_FIELD_IDS) {
    const value = persisted[id];
    if (typeof value === "string") values[id] = value;
  }
  return values;
}

function readValues(): CostValues {
  const stored = loadPersistedState<{ values?: unknown }>("local", STORAGE_KEYS.cost, COST_STORE_VERSION);
  return cleanValues(stored.values);
}

export const useCostStore = createStore<CostState>((set, get) => ({
  values: readValues(),
  setField: (id, value) => {
    if (get().values[id] === value) return;
    set({ values: { ...get().values, [id]: value } });
  },
}));

export function initCostStorageSync(): void {
  initStoreSync<CostState>({
    store: useCostStore,
    kind: "local",
    key: STORAGE_KEYS.cost,
    version: COST_STORE_VERSION,
    snapshot: (store) => ({ values: store.values }),
    apply: (state, persisted) => {
      const values = cleanValues((persisted as { values?: unknown } | undefined)?.values);
      if (COST_FIELD_IDS.some((id) => values[id] !== state.values[id])) useCostStore.setState({ values });
    },
  });
}
