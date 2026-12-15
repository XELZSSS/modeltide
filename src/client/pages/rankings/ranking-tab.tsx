import type { ReactNode } from "react";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import type { ListState } from "@/client/api/query/list-state";
import type { ApiDomain } from "@/shared/config/api";

export function createRankingTab<T>(
  useStateHook: () => ListState<T>,
  domain: ApiDomain,
  render: (state: ListState<T>) => ReactNode,
): () => ReactNode {
  return function RankingTab() {
    const state = useStateHook();
    return (
      <TabStateShell state={state} domain={domain}>
        {render(state)}
      </TabStateShell>
    );
  };
}
