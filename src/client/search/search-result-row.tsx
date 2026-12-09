import { useTranslation } from "@/client/i18n";
import { cn } from "@/client/utils/cn";
import { formatScore } from "@/shared/utils";
import type { SearchResult } from "./types";

interface SearchResultRowProps {
  result: SearchResult;
  active: boolean;
  optionId: string;
  onHover: () => void;
  onSelect: () => void;
}

export default function SearchResultRow({ result, active, optionId, onHover, onSelect }: SearchResultRowProps) {
  const { t } = useTranslation();

  return (
    // Keyboard selection happens on the combobox input via aria-activedescendant; rows are never focused.
    <div
      id={optionId}
      role="option"
      aria-selected={active}
      tabIndex={-1}
      className={cn(
        "w-full cursor-pointer rounded-md p-2.5 text-left ui-motion",
        active ? "bg-surface-hover" : "hoverable:hover:bg-surface-hover",
      )}
      onMouseEnter={onHover}
      onMouseDown={(event) => event.preventDefault()}
      onClick={onSelect}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="truncate ui-body font-medium" title={result.name}>
          {result.name}
        </span>
        {typeof result.score === "number" && Number.isFinite(result.score) && (
          <span
            className="ml-2 shrink-0 font-mono ui-caption tabular-nums"
            title={result.scoreLabel ? t(result.scoreLabel) : undefined}
          >
            {formatScore(result.score, t)}
          </span>
        )}
      </span>
      <span className="mt-1 flex min-w-0 items-center gap-2">
        <span className="shrink-0 ui-caption">{t(result.source)}</span>
        {result.provider && <span className="min-w-0 truncate ui-meta">{result.provider}</span>}
      </span>
    </div>
  );
}
