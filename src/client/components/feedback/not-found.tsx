import { ArrowLeft } from "@/client/components/ui/icons";
import type { TranslationKey } from "@/shared/i18n";
import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";
import { buttonVariants } from "@/client/components/ui/button-variants";
import PageContainer from "@/client/components/layout/page-container";
import SafeLink from "@/client/components/ui/safe-link";

interface NotFoundProps {
  headingKey?: TranslationKey;
  bodyKey?: TranslationKey;
  code?: string | null;
}

export default function NotFound({ headingKey = "notFoundTitle", bodyKey = "notFound", code = "404" }: NotFoundProps) {
  const { t } = useTranslation();

  return (
    <PageContainer>
      <div className="flex flex-col items-center justify-center gap-4 py-16 text-center sm:py-24">
        {code && <div className="rounded-xl border border-border bg-muted px-4 py-2 ui-display">{code}</div>}
        <h1 className="ui-section-title">{t(headingKey)}</h1>
        <p className="max-w-md ui-body-secondary text-pretty">{t(bodyKey)}</p>
        <SafeLink href="/" className={cn("mt-2", buttonVariants({ variant: "primary", size: "md" }))}>
          <ArrowLeft size={14} aria-hidden="true" />
          {t("backToHome")}
        </SafeLink>
      </div>
    </PageContainer>
  );
}
