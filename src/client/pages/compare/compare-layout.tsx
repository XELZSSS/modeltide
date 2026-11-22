import type { ReactNode } from "react";
import { useTranslation } from "@/client/i18n";
import DetailPageLayout from "@/client/components/layout/detail-page-layout";
import SuspenseQuery from "@/client/router/suspense-query";
import type { ArtificialAnalysisModel } from "@/shared/types";
import CompareContent from "./compare-content";

interface CompareLayoutProps {
  backTo: string;
  title: string;
  children?: (models: ArtificialAnalysisModel[]) => ReactNode;
}

export default function CompareLayout({ backTo, title, children }: CompareLayoutProps) {
  const { t } = useTranslation();

  return (
    <DetailPageLayout backLabelKey="back" backTo={backTo} title={title} description={t("artificialSource")} compact>
      <SuspenseQuery>
        <CompareContent backTo={backTo}>{children}</CompareContent>
      </SuspenseQuery>
    </DetailPageLayout>
  );
}
