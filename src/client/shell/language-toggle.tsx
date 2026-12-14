import { useRef, useState } from "react";
import { Check, Languages } from "@/client/components/ui/icons";
import { useTranslation } from "@/client/i18n";
import { ICON_BUTTON } from "@/client/components/ui/interactive-classes";
import { useClickOutside } from "@/client/hooks/use-click-outside";
import { cn } from "@/client/utils/cn";
import type { Lang } from "@/shared/i18n";

const OPTIONS = [
  { value: "zh", label: "langZh" },
  { value: "en", label: "langEn" },
] as const satisfies readonly { value: Lang; label: "langZh" | "langEn" }[];

export default function LanguageToggle() {
  const { t, lang, setLang } = useTranslation();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useClickOutside(root, () => {
    setOpen(false);
  });

  function choose(value: Lang): void {
    setLang(value);
    setOpen(false);
  }

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        className={ICON_BUTTON}
        aria-label={t("language")}
        aria-haspopup="menu"
        aria-expanded={open}
        title={t("language")}
        onClick={() => setOpen(!open)}
      >
        <Languages size={16} aria-hidden="true" />
      </button>

      {open && (
        <div
          className="absolute top-full right-0 z-30 mt-1.5 w-32 ui-overlay ui-anim-pop p-1"
          role="menu"
          tabIndex={-1}
          aria-label={t("language")}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          {OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={lang === option.value}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left ui-motion",
                lang === option.value
                  ? "bg-selected text-text-primary"
                  : "text-text-secondary hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary",
              )}
              onClick={() => choose(option.value)}
            >
              <span className="ui-body">{t(option.label)}</span>
              {lang === option.value && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
