import { qArtificialList } from "@/client/api/query/catalog";
import AaView from "./aa-view";
import { createRankingTab } from "./ranking-tab";

export default createRankingTab(qArtificialList.useSuspenseListState, "artificialIndex", (state) => (
  <AaView rankings={state.items} partial={state.partial} />
));
