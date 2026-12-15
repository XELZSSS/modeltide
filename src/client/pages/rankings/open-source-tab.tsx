import { qOpenSourceModelsList } from "@/client/api/query/catalog";
import OpenSourceRankingsView from "./open-source-view";
import { createRankingTab } from "./ranking-tab";

export default createRankingTab(qOpenSourceModelsList.useSuspenseListState, "openSourceModels", (state) => (
  <OpenSourceRankingsView rankings={state.items} />
));
