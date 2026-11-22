import type { ReactNode } from "react";
import PageContainer from "@/client/components/layout/page-container";
import PageHeader from "@/client/components/layout/page-header";
import TabContainer from "@/client/components/navigation/tab-container";
import type { TabItem } from "@/client/components/navigation/tabs";
import { PAGE_BLOCK_GAP } from "@/client/nav/layout";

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
}: {
  title: string;
  description?: string;
  compact?: boolean;
  tabs: TabItem[];
  activeTab: string;
  tabSize?: "sm" | "md";
  tabFill?: boolean;
  actions?: ReactNode;
  onTabChange?: (tabId: string) => void;
  onTabIntent?: (tabId: string, active: boolean) => void;
  children?: ReactNode;
}) {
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
          onTabIntent={(tabId, active) => onTabIntent?.(tabId, active)}
          onTabChange={(tabId) => onTabChange?.(tabId)}
        >
          {children}
        </TabContainer>
      </div>
    </PageContainer>
  );
}
