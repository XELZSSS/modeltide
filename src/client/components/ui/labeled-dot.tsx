import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import Dot from "@/client/components/ui/dot";

interface LabeledDotProps {
  color?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}

export default function LabeledDot({ color, title, className, children }: LabeledDotProps) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2", className)}>
      <Dot size="sm" color={color} />
      <span className="min-w-0 truncate ui-body font-medium" title={title}>
        {children}
      </span>
    </span>
  );
}
