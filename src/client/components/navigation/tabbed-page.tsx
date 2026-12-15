import type { ComponentProps, ReactNode } from "react";
import PageContainer from "@/client/components/layout/page-container";
import PageHeader from "@/client/components/layout/page-header";
import TabContainer from "@/client/components/navigation/tab-container";
import { PAGE_BLOCK_GAP } from "@/client/nav/layout";

type TabbedPageTabsProps = Omit<ComponentProps<typeof TabContainer>, "fill" | "ariaLabel" | "children">;

interface TabbedPageProps extends TabbedPageTabsProps {
  title: string;
  description?: string;
  compact?: boolean;
  tabFill?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}

export default function TabbedPage({
  title,
  description,
  compact = false,
  tabs,
  activeTab,
  tabSize = "sm",
  tabFill = false,
  actions,
  onTabChange,
  onTabIntent,
  children,
}: TabbedPageProps) {
  return (
    <PageContainer>
      <div className={PAGE_BLOCK_GAP}>
        <PageHeader compact={compact} title={title} description={description} actions={actions} />
        <TabContainer
          tabs={tabs}
          activeTab={activeTab}
          tabSize={tabSize}
          fill={tabFill}
          ariaLabel={title}
          onTabIntent={onTabIntent}
          onTabChange={onTabChange}
        >
          {children}
        </TabContainer>
      </div>
    </PageContainer>
  );
}
