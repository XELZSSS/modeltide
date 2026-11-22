import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { PAGE_GUTTER, PAGE_WIDTH } from "@/client/nav/layout";

interface PageContainerProps {
  className?: string;
  children?: ReactNode;
}

export default function PageContainer({ className, children }: PageContainerProps) {
  return <div className={cn(PAGE_WIDTH, PAGE_GUTTER, "pt-6 pb-10 sm:pt-10", className)}>{children}</div>;
}
