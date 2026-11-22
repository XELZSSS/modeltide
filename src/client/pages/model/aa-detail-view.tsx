import { useSuspenseArtificialRankingsState } from "@/client/api/view-models";
import ModelMiss from "@/client/components/feedback/model-miss";
import PartialNotice from "@/client/components/feedback/partial-notice";
import DetailShell, { findModel } from "./detail-views";
import AaContent from "./aa-detail";
import { useModelLookup } from "./use-model-lookup";

export default function AaDetailView({ decodedId }: { decodedId: string }) {
  const state = useSuspenseArtificialRankingsState();
  const { model, partial } = useModelLookup(findModel(state.items, decodedId, "id", "slug"), state.partial);

  if (!model) return <ModelMiss partial={partial} />;

  return (
    <DetailShell source="aa" title={model.name}>
      {partial && <PartialNotice />}
      <AaContent model={model} />
    </DetailShell>
  );
}
