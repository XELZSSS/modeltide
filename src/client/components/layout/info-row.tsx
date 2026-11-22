import type { ReactNode } from "react";

interface InfoRowProps {
  label: string;
  children?: ReactNode;
}

export default function InfoRow({ label, children }: InfoRowProps) {
  return (
    <div className="flex min-w-0 flex-row items-baseline justify-between gap-3 border-b border-border/60 py-1.5 last:border-0">
      <p className="shrink-0 ui-caption">{label}</p>
      <div
        className="min-w-0 text-right ui-mono-value font-medium break-words md:truncate"
        title={typeof children === "string" ? children : undefined}
      >
        {children}
      </div>
    </div>
  );
}
