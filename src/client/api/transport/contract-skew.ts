import { createStore } from "@/client/utils/store";

interface ContractSkewState {
  skew: boolean;
}

const useContractSkewStore = createStore<ContractSkewState>(() => ({ skew: false }));

export function noteContractSkew(skew: boolean): void {
  if (useContractSkewStore.getState().skew !== skew) useContractSkewStore.setState({ skew });
}

export function useContractSkew(): boolean {
  return useContractSkewStore((state) => state.skew);
}
