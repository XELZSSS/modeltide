import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import Card from "@/client/components/layout/card";
import type { IconComponent } from "@/client/components/ui/icons";

interface EmptyStateProps {
  icon?: IconComponent;
  message: string;
  title?: string;
  details?: string[];
  variant?: "empty" | "error" | "plain";
  compact?: boolean;
  action?: ReactNode;
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  message,
  title,
  details = [],
  variant = "empty",
  compact = false,
  action,
  className,
}: EmptyStateProps) {
  const classes =
    variant === "plain"
      ? cn("flex flex-col items-center justify-center gap-2 text-center", className)
      : cn(
          compact
            ? "flex flex-col items-center justify-center gap-2 p-6 text-center"
            : "flex min-h-50 flex-col items-center justify-center gap-3 p-8 text-center sm:min-h-60 sm:p-10",
          className,
        );

  const content = (
    <>
      {Icon && <Icon size={compact ? 24 : 32} className="text-text-tertiary opacity-50" aria-hidden="true" />}
      {title && <p className="text-center ui-card-title text-text-primary">{title}</p>}
      <p className="max-w-md text-center ui-body-secondary text-pretty">{message}</p>
      {action != null && <div className="mt-1 flex flex-wrap items-center justify-center gap-2">{action}</div>}
      {details.length > 0 && (
        <ul className="max-w-md space-y-0.5 text-center ui-meta">
          {details.map((line) => (
            <li key={line} className="font-mono break-words">
              {line}
            </li>
          ))}
        </ul>
      )}
    </>
  );

  const role = variant === "error" ? "alert" : "status";

  return variant === "plain" ? (
    <div className={classes} role={role}>
      {content}
    </div>
  ) : (
    <Card className={classes} role={role}>
      {content}
    </Card>
  );
}
