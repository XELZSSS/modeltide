import type { ReactNode } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";

interface StatCardProps {
  label: string;
  badge?: ReactNode;
  children?: ReactNode;
}

export default function StatCard({ label, badge, children }: StatCardProps) {
  return (
    <Card>
      <CardContent compact className="flex flex-col items-center justify-center gap-1.5 text-center">
        <div className="flex max-w-full min-w-0 items-center justify-center gap-1.5">
          <p className="min-w-0 ui-meta font-medium break-words md:truncate" title={label}>
            {label}
          </p>
          {badge}
        </div>
        <div className="ui-metric">{children}</div>
      </CardContent>
    </Card>
  );
}
