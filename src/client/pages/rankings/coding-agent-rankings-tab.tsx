import { useSuspenseCodingAgentRankings } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import CodingAgentView from "./coding-agent-view";

export default function CodingAgentRankingsTab() {
  const state = useSuspenseCodingAgentRankings();
  return (
    <TabStateShell state={state} domain="codingAgentRankings">
      <CodingAgentView rows={state.items} />
    </TabStateShell>
  );
}
