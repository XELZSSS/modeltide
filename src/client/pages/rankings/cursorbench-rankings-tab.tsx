import { useSuspenseCursorBenchState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import CursorBenchView from "./cursorbench-view";

export default function CursorBenchRankingsTab() {
  const state = useSuspenseCursorBenchState();
  return (
    <TabStateShell state={state} domain="cursorBench">
      <CursorBenchView rows={state.items} />
    </TabStateShell>
  );
}
