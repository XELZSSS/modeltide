import { useMemo } from "react";
import { qOpenRouterList } from "@/client/api/query/catalog";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import { servedRankEntries, todayIso } from "@/shared/config/time";
import OpenRouterRankingsView from "./openrouter-rankings-view";

export default function OpenRouterTab() {
  const state = qOpenRouterList.useSuspenseListState();
  const today = todayIso();
  const items = useMemo(() => servedRankEntries(state.items, today), [state.items, today]);
  return (
    <TabStateShell state={{ ...state, items }} domain="openRouterRankings">
      <OpenRouterRankingsView rows={items} />
    </TabStateShell>
  );
}
