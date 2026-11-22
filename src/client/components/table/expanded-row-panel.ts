import { createElement, type ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { ROW_PADDING } from "@/client/nav/layout";

export const rowPanelId = (rowId: string): string => `${rowId}-panel`;

export function ExpandedRowPanel({
  rowId,
  rowName,
  className,
  children,
}: {
  rowId: string;
  rowName: string;
  className?: string;
  children?: ReactNode;
}): ReactNode {
  return createElement(
    "div",
    {
      id: rowPanelId(rowId),
      role: "region",
      "aria-label": rowName,
      className: cn(ROW_PADDING, className),
    },
    children,
  );
}
