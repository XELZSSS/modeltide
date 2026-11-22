import { useSuspenseOpenRouterRankings } from "@/client/api/view-models";
import ModelMiss from "@/client/components/feedback/model-miss";
import Notice from "@/client/components/feedback/notice";
import PartialNotice from "@/client/components/feedback/partial-notice";
import { useTranslation } from "@/client/i18n";
import { isRetiredRankEntry } from "@/shared/config/time";
import DetailShell, { findModel } from "./detail-views";
import OrContent from "./openrouter-detail";
import { useModelLookup } from "./use-model-lookup";

export default function OrDetailView({ decodedId }: { decodedId: string }) {
  const { t } = useTranslation();
  const state = useSuspenseOpenRouterRankings();
  const { model, partial } = useModelLookup(findModel(state.items, decodedId, "id"), state.partial);

  if (!model) return <ModelMiss partial={partial} />;

  const retired = isRetiredRankEntry(model.expiresAt);

  return (
    <DetailShell source="or" title={model.name}>
      {retired && <Notice>{t("rankEntryRetired")}</Notice>}
      {partial && <PartialNotice />}
      <OrContent model={model} />
    </DetailShell>
  );
}
