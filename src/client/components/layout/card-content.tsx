import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";

interface CardContentProps {
  compact?: boolean;
  className?: string;
  children?: ReactNode;
}

export default function CardContent({ className, children }: CardContentProps) {
  return <div className={cn("min-w-0", "p-4", className)}>{children}</div>;
}
