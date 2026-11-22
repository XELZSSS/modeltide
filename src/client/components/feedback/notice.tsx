import type { ReactNode } from "react";
import { TriangleAlert } from "@/client/components/ui/icons";

export default function Notice({ children }: { children?: ReactNode }) {
  return (
    <output className="mb-3 flex items-start gap-2 rounded-lg border border-warning/25 bg-warning-light px-3 py-2 ui-caption text-text-secondary">
      <TriangleAlert size={14} className="mt-px shrink-0 text-warning" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </output>
  );
}
