import PageContainer from "@/client/components/layout/page-container";
import PageHeader from "@/client/components/layout/page-header";
import { PAGE_BLOCK_GAP } from "@/client/nav/layout";
import SuspenseQuery from "@/client/router/suspense-query";
import SearchInput from "@/client/search/search-input";
import { useTranslation } from "@/client/i18n";
import ReleasesData from "./releases-data";

export default function ReleasesView() {
  const { t } = useTranslation();

  return (
    <PageContainer>
      <div className={PAGE_BLOCK_GAP}>
        <PageHeader title={t("releases")} description={t("releaseDataSources")} actions={<SearchInput />} />
        <SuspenseQuery>
          <ReleasesData />
        </SuspenseQuery>
      </div>
    </PageContainer>
  );
}
