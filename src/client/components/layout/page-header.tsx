import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  compact?: boolean;
  actions?: ReactNode;
}

export default function PageHeader({ title, description, compact = false, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
      <div className="min-w-0">
        <h1 className={compact ? "ui-page-title-compact" : "ui-page-title"}>{title}</h1>
        {description && <p className="mt-3 max-w-prose ui-body-secondary text-pretty">{description}</p>}
      </div>
      {actions != null && (
        <div className="flex w-full max-w-full min-w-0 items-center gap-2 sm:w-auto sm:shrink-0">{actions}</div>
      )}
    </header>
  );
}
