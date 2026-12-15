import { qCodingAgentRankings } from "@/client/api/query/catalog";
import CodingAgentView from "./coding-agent-view";
import { createRankingTab } from "./ranking-tab";

export default createRankingTab(qCodingAgentRankings.useSuspenseListState, "codingAgentRankings", (state) => (
  <CodingAgentView rows={state.items} />
));
