import { useSuspenseDecisionIndexState } from "@/client/api/view-models";
import PartialNotice from "@/client/components/feedback/partial-notice";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";
import ModelMiss from "@/client/components/feedback/model-miss";
import DecisionFacts from "./decision-facts";
import DetailShell from "./detail-views";
import { useModelLookup } from "./use-model-lookup";

export default function DecisionDetail({ decodedId }: { decodedId: string }) {
  const state = useSuspenseDecisionIndexState();
  const { model, partial } = useModelLookup(
    state.items.find((item) => item.id === decodedId),
    state.partial,
  );

  if (!model) return <ModelMiss partial={partial} />;

  return (
    <DetailShell source="decision" title={model.name}>
      <div className={DETAIL_BLOCK_GAP}>
        {partial && <PartialNotice />}
        <DecisionFacts entry={model} />
      </div>
    </DetailShell>
  );
}
