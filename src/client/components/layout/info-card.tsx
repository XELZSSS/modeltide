import type { ReactNode } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";

interface InfoCardProps {
  title: string;
  children?: ReactNode;
}

export default function InfoCard({ title, children }: InfoCardProps) {
  return (
    <Card>
      <CardContent>
        <p className="mb-4 ui-card-title">{title}</p>
        <div className="flex min-w-0 flex-col gap-2">{children}</div>
      </CardContent>
    </Card>
  );
}
