import type { ReactNode } from "react";
import Card from "@/client/components/layout/card";
import CardContent from "@/client/components/layout/card-content";
import CardHeader from "@/client/components/layout/card-header";
import EmptyState from "@/client/components/feedback/empty-state";
import { useTranslation } from "@/client/i18n";

interface HomeCardProps {
  title: string;
  subtitle: string;
  empty: boolean;
  children: ReactNode;
}

export default function HomeCard({ title, subtitle, empty, children }: HomeCardProps) {
  const { t } = useTranslation();

  return (
    <Card className="h-full">
      <CardContent className="flex h-full flex-col">
        <CardHeader title={title} subtitle={subtitle} />
        {empty ? <EmptyState variant="plain" compact className="min-h-50" message={t("notAvailable")} /> : children}
      </CardContent>
    </Card>
  );
}
