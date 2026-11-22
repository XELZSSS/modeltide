import type { ReactNode } from "react";
import type { TranslationKey } from "@/shared/i18n";
import BackButton from "@/client/shell/back-button";
import PageContainer from "@/client/components/layout/page-container";
import PageHeader from "@/client/components/layout/page-header";
import { DETAIL_BLOCK_GAP } from "@/client/nav/layout";

interface DetailPageLayoutProps {
  backLabelKey: TranslationKey;
  backTo: string;
  title: string;
  description?: string;
  compact?: boolean;
  children?: ReactNode;
}

export default function DetailPageLayout({
  backLabelKey,
  backTo,
  title,
  description,
  compact,
  children,
}: DetailPageLayoutProps) {
  return (
    <PageContainer>
      <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
        <BackButton labelKey={backLabelKey} to={backTo} />
        <div className={DETAIL_BLOCK_GAP}>
          <PageHeader compact={compact} title={title} description={description} />
          {children}
        </div>
      </div>
    </PageContainer>
  );
}
