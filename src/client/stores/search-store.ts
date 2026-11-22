import { createStore } from "@/client/utils/store";
import { boundedRecord } from "@/client/utils/lru";

const MAX_REMEMBERED_ROUTES = 32;

interface SearchState {
  terms: Record<string, string>;
  setTerm: (route: string, term: string) => void;
}

export const useSearchStore = createStore<SearchState>((set, get) => ({
  terms: {},
  setTerm: (route, term) => set({ terms: boundedRecord(get().terms, route, term, MAX_REMEMBERED_ROUTES) }),
}));
