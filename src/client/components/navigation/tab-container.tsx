import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import SegmentedGroup from "@/client/components/ui/segmented-group";
import TabButton from "@/client/components/navigation/tab-button";
import { useRovingRadio, type TabItem } from "@/client/components/navigation/tabs";

export default function TabContainer({
  tabs,
  activeTab,
  tabSize = "sm",
  fill = false,
  ariaLabel,
  onTabChange,
  onTabIntent,
  children,
}: {
  tabs: TabItem[];
  activeTab: string;
  tabSize?: "sm" | "md";
  fill?: boolean;
  ariaLabel?: string;
  onTabChange?: (tabId: string) => void;
  onTabIntent?: (tabId: string, active: boolean) => void;
  children?: ReactNode;
}) {
  const groupClasses = cn("w-fit max-w-full flex-wrap", fill && "w-full sm:w-full");
  const { onKeydown } = useRovingRadio({
    items: () => tabs.map((tab) => tab.id),
    activeId: () => activeTab,
    elementId: (tabId) => `tab-${tabId}`,
    select: (tabId) => onTabChange?.(tabId),
  });
  return (
    <div className="flex flex-col gap-4">
      <SegmentedGroup role="tablist" aria-label={ariaLabel} className={groupClasses} onKeyDown={onKeydown}>
        {tabs.map((tab) => (
          <TabButton
            key={tab.id}
            className={fill ? "flex-1 sm:flex-auto sm:shrink sm:text-center" : undefined}
            active={activeTab === tab.id}
            size={tabSize}
            tabIndex={activeTab === tab.id ? 0 : -1}
            ariaControls={activeTab === tab.id ? `panel-${tab.id}` : undefined}
            id={`tab-${tab.id}`}
            onIntent={(active) => onTabIntent?.(tab.id, active)}
            onClick={() => onTabChange?.(tab.id)}
          >
            {tab.label}
          </TabButton>
        ))}
      </SegmentedGroup>
      <div
        key={activeTab}
        role="tabpanel"
        id={`panel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
        tabIndex={0}
        className="flex min-w-0 ui-anim-swap flex-col gap-4"
      >
        {children}
      </div>
    </div>
  );
}
