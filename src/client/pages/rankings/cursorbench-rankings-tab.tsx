import { qCursorBench } from "@/client/api/query/catalog";
import CursorBenchView from "./cursorbench-view";
import { createRankingTab } from "./ranking-tab";

export default createRankingTab(qCursorBench.useSuspenseListState, "cursorBench", (state) => (
  <CursorBenchView rows={state.items} />
));
