import { useMemo } from "react";
import { useSuspenseOpenRouterRankings } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import { servedRankEntries, todayIso } from "@/shared/config/time";
import OpenRouterRankingsView from "./openrouter-rankings-view";

export default function OpenRouterTab() {
  const state = useSuspenseOpenRouterRankings();
  const today = todayIso();
  const items = useMemo(() => servedRankEntries(state.items, today), [state.items, today]);
  return (
    <TabStateShell state={{ ...state, items }} domain="openRouterRankings">
      <OpenRouterRankingsView rows={items} />
    </TabStateShell>
  );
}
