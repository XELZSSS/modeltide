import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";

interface LoadingDotsProps {
  className?: string;
}

export default function LoadingDots({ className }: LoadingDotsProps) {
  const { t } = useTranslation();
  return (
    <output aria-live="polite" className="inline-flex items-center">
      <span className={cn("ui-dots", className)} aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span className="sr-only">{t("loading")}</span>
    </output>
  );
}
