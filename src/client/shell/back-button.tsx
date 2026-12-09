import { useLocation, useNavigate } from "react-router";
import { ArrowLeft } from "@/client/components/ui/icons";
import type { TranslationKey } from "@/shared/i18n";
import { useTranslation } from "@/client/i18n";
import { canGoBack, historyFrom, navigate } from "@/client/router/navigation";
import Button from "@/client/components/ui/button";

interface BackButtonProps {
  labelKey: TranslationKey;
  to: string;
}

export default function BackButton({ labelKey, to }: BackButtonProps) {
  const { t } = useTranslation();
  const routerNavigate = useNavigate();
  useLocation();

  const previous = historyFrom();
  const label = previous === null || previous === to ? t(labelKey) : t("back");

  const goBack = (): void => {
    if (canGoBack()) void routerNavigate(-1);
    else navigate(to, true);
  };

  return (
    <Button size="sm" variant="outline" className="self-start" onClick={goBack}>
      <ArrowLeft className="size-4" />
      {label}
    </Button>
  );
}
