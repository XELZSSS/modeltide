import { useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import AaView from "./aa-view";

export default function ModelRankingsTab() {
  const state = useSuspenseArtificialRankingsState();
  return (
    <TabStateShell state={state} domain="artificialIndex">
      <AaView rankings={state.items} partial={state.partial} />
    </TabStateShell>
  );
}
