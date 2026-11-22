import type { ReactNode } from "react";
import { useDocumentViewTitle } from "@/client/router/document-meta";
import { useTranslation } from "@/client/i18n";
import { SOURCES } from "@/client/nav/sources";
import type { ModelSource } from "@/shared/types";
import DetailPageLayout from "@/client/components/layout/detail-page-layout";

type StringKey<T> = { [K in keyof T]: T[K] extends string | undefined ? K & string : never }[keyof T];

export function findModel<T>(data: T[], id: string, ...keys: StringKey<T>[]): T | undefined {
  for (const key of keys) {
    const hit = data.find((item) => (item as Record<string, unknown>)[key] === id);
    if (hit) return hit;
  }
  return undefined;
}

interface DetailShellProps {
  source: ModelSource;
  title: string;
  children?: ReactNode;
}

export default function DetailShell({ source, title, children }: DetailShellProps) {
  const { t } = useTranslation();
  useDocumentViewTitle(title);
  const config = SOURCES[source];

  return (
    <DetailPageLayout
      backLabelKey={config.backLabelKey}
      backTo={config.backTo}
      title={title}
      description={t(config.labelKey)}
    >
      {children}
    </DetailPageLayout>
  );
}
