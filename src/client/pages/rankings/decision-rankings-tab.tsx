import { useSuspenseDecisionIndexState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import DecisionRankingsView from "./decision-view";

export default function DecisionRankingsTab() {
  const state = useSuspenseDecisionIndexState();
  return (
    <TabStateShell state={state} domain="decisionIndex">
      <DecisionRankingsView rankings={state.items} />
    </TabStateShell>
  );
}
