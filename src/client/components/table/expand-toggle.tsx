import type { MouseEvent } from "react";
import { ChevronRight } from "@/client/components/ui/icons";
import Button from "@/client/components/ui/button";
import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";
import { rowPanelId } from "./expanded-row-panel.ts";

export default function ExpandToggle({
  rowId,
  rowName,
  isExpanded,
  size = 14,
  onToggleExpand,
}: {
  rowId: string;
  rowName: string;
  isExpanded: boolean;
  size?: number;
  onToggleExpand?: (rowId: string | null) => void;
}) {
  const { t } = useTranslation();
  const label = `${isExpanded ? t("collapseRow") : t("expandRow")} ${rowName}`;
  const onToggle = (event: MouseEvent): void => {
    event.stopPropagation();
    onToggleExpand?.(isExpanded ? null : rowId);
  };
  return (
    <Button
      variant="ghost"
      size="icon"
      className="-mt-2 -ml-2 size-10 shrink-0 md:mt-0 md:ml-0 md:size-7"
      aria-expanded={isExpanded}
      aria-label={label}
      aria-controls={isExpanded ? rowPanelId(rowId) : undefined}
      onClick={onToggle}
    >
      <span className={cn("shrink-0 text-text-secondary ui-motion", isExpanded && "rotate-90")}>
        <ChevronRight size={size} />
      </span>
    </Button>
  );
}
