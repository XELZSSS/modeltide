import { useEffect, useState } from "react";
import { cn } from "@/client/utils/cn";
import { useTranslation } from "@/client/i18n";
import { MOTION_FAST_MS } from "@/client/motion";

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

export function DelayedDots() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), MOTION_FAST_MS);
    return () => clearTimeout(timer);
  }, []);

  return visible ? <LoadingDots className="text-text-tertiary" /> : null;
}
