import { useSuspenseOpenSourceModelsState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import OpenSourceRankingsView from "./open-source-view";

export default function OpenSourceTab() {
  const state = useSuspenseOpenSourceModelsState();
  return (
    <TabStateShell state={state} domain="openSourceModels">
      <OpenSourceRankingsView rankings={state.items} />
    </TabStateShell>
  );
}
