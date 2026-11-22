import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";

interface CardContentProps {
  compact?: boolean;
  className?: string;
  children?: ReactNode;
}

export default function CardContent({ compact = false, className, children }: CardContentProps) {
  return <div className={cn("min-w-0", compact ? "p-4" : "p-4 sm:p-5", className)}>{children}</div>;
}
