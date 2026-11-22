import { useHallucinationRankings, useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import TabStateShell from "@/client/components/navigation/tab-state-shell";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";
import { isHallucinationDataUnavailable } from "@/shared/utils/hallucination";
import HallucinationRankingsView from "./hallucination-view";

export default function HallucinationRankingsTab() {
  const state = useSuspenseArtificialRankingsState();
  const rankings = useHallucinationRankings(state.items);
  const { t } = useTranslation();
  return (
    <TabStateShell state={state} domain="artificialIndex">
      {isHallucinationDataUnavailable(state.items, rankings) ? (
        <EmptyState variant="error" message={t("rankingsUnavailable")} />
      ) : (
        <HallucinationRankingsView rankings={rankings} models={state.items} />
      )}
    </TabStateShell>
  );
}
