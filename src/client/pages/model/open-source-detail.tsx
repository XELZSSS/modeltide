import { useTranslation } from "@/client/i18n";
import { formatShortNumber } from "@/shared/utils";
import { shortModelId } from "@/shared/utils/models";
import { qOpenSourceModelById } from "@/client/api/query/catalog";
import PartialNotice from "@/client/components/feedback/partial-notice";
import StatGrid from "@/client/components/layout/stat-grid";
import Badge from "@/client/components/ui/badge";
import StatCard from "@/client/components/layout/stat-card";
import PageSection from "@/client/components/layout/page-section";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";
import ModelMiss from "@/client/components/feedback/model-miss";
import OsModelFacts from "./os-model-facts";
import DetailShell from "./detail-views";
import { useModelLookup } from "./use-model-lookup";

export default function OpenSourceDetail({ decodedId }: { decodedId: string }) {
  const { t } = useTranslation();
  const state = qOpenSourceModelById(decodedId).useSuspenseListState();
  const { model, partial } = useModelLookup(state.items[0], state.partial);

  if (!model) return <ModelMiss partial={partial} />;

  const tags = model.tags ?? [];

  return (
    <DetailShell source="os" title={shortModelId(model.id)}>
      <div className={DETAIL_BLOCK_GAP}>
        {partial && <PartialNotice />}
        <StatGrid columns={2}>
          <StatCard label={t("downloads")}>{formatShortNumber(model.downloads, t("notAvailable"))}</StatCard>
          <StatCard label={t("likes")}>{formatShortNumber(model.likes, t("notAvailable"))}</StatCard>
        </StatGrid>
        <OsModelFacts entry={model} />
        {tags.length > 0 && (
          <PageSection title={t("tags")}>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag}>
                  <span className="min-w-0 break-words whitespace-normal md:truncate" title={tag}>
                    {tag}
                  </span>
                </Badge>
              ))}
            </div>
          </PageSection>
        )}
      </div>
    </DetailShell>
  );
}
