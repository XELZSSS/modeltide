import { ChevronLeft, ChevronRight } from "@/client/components/ui/icons";
import { useTranslation } from "@/client/i18n";
import Button from "@/client/components/ui/button";

export default function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange?: (page: number) => void;
}) {
  const { t } = useTranslation();
  if (totalPages <= 1) return null;
  return (
    <nav aria-label={t("pagination")} className="flex items-center justify-center gap-3 pt-2">
      <Button
        variant="outline"
        size="icon"
        aria-label={t("previousPage")}
        disabled={page <= 1}
        onClick={() => onChange?.(page - 1)}
      >
        <ChevronLeft size={16} />
      </Button>
      <span className="min-w-16 text-center ui-caption tabular-nums" aria-live="polite">
        {page} / {totalPages}
      </span>
      <Button
        variant="outline"
        size="icon"
        aria-label={t("nextPage")}
        disabled={page >= totalPages}
        onClick={() => onChange?.(page + 1)}
      >
        <ChevronRight size={16} />
      </Button>
    </nav>
  );
}
