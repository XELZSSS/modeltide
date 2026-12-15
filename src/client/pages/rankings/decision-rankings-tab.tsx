import { qDecisionIndex } from "@/client/api/query/catalog";
import DecisionRankingsView from "./decision-view";
import { createRankingTab } from "./ranking-tab";

export default createRankingTab(qDecisionIndex.useSuspenseListState, "decisionIndex", (state) => (
  <DecisionRankingsView rankings={state.items} />
));
