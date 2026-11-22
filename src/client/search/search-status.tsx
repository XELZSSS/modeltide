import { useTranslation } from "@/client/i18n";

const PADDING = {
  compact: { message: "p-3", partial: "px-3 pt-1 pb-2" },
  spacious: { message: "p-4", partial: "px-3 pt-2" },
} as const;

interface SearchStatusProps {
  resultCount: number;
  pending: boolean;
  failure: { title: string; message: string } | null;
  partial: boolean;
  padding: keyof typeof PADDING;
}

export default function SearchStatus({ resultCount, pending, failure, partial, padding }: SearchStatusProps) {
  const { t } = useTranslation();
  const pad = PADDING[padding];

  if (resultCount === 0) {
    if (pending) {
      return <output className={`block ${pad.message} text-center ui-body-secondary`}>{t("searching")}</output>;
    }
    if (failure) {
      return (
        <div className={pad.message} role="alert">
          <p className="ui-body-secondary">{failure.title}</p>
          <p className="mt-0.5 ui-meta">{failure.message}</p>
        </div>
      );
    }
    return <output className={`block ${pad.message} ui-body-secondary`}>{t("noResults")}</output>;
  }

  if (!partial) return null;

  return <output className={`block ${pad.partial} ui-meta`}>{t("partialDataNotice")}</output>;
}
