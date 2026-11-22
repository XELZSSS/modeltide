import type { ReactNode } from "react";
import { X } from "@/client/components/ui/icons";
import { useTranslation } from "@/client/i18n";
import Button from "@/client/components/ui/button";

interface SheetHeaderProps {
  title?: string;
  children?: ReactNode;
  onClose: () => void;
}

export default function SheetHeader({ title, children, onClose }: SheetHeaderProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between gap-3">
      <p className="ui-card-title">{children ?? title}</p>
      <Button variant="ghost" size="icon" aria-label={t("close")} onClick={onClose}>
        <X className="size-4" aria-hidden="true" />
      </Button>
    </div>
  );
}
