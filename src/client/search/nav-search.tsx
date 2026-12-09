import { useEffect, useRef, useState } from "react";
import { Search } from "@/client/components/ui/icons";
import Input from "@/client/components/ui/input";
import { ICON_BUTTON } from "@/client/components/ui/interactive-classes";
import { useTranslation } from "@/client/i18n";
import { navigate } from "@/client/router/navigation";
import { errorTextOf } from "@/client/api/present/error-text";
import SearchResultList from "./search-result-list";
import SearchStatus from "./search-status";
import { useCombobox } from "./use-combobox";
import { useSearchAllRankings } from "./use-search";
import type { SearchResult } from "./types";

const NAV_QUERY = "(min-width: 48rem)";

export default function NavSearch() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const resultsRef = useRef<SearchResult[]>([]);

  const controller = useCombobox({
    initialValue: "",
    minQuery: 1,
    itemCount: () => resultsRef.current.length,
    isOpen: open,
    isFocused,
    setOpen,
    setFocused: setIsFocused,
    onSelect: (index) => {
      const result = resultsRef.current[index];
      if (result !== undefined) navigate(result.link);
    },
  });

  const {
    containerRef,
    inputRef,
    listboxId,
    inputValue,
    debounced,
    activeIndex,
    onChange,
    onFocus,
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
    onHover,
    onSelectIndex,
    onClear,
  } = controller;

  const { results, isPending, error, partial } = useSearchAllRankings(debounced, {
    defer: !open,
    warm: open,
  });

  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  const failure = errorTextOf(error, t);

  const toggle = (): void => {
    if (open) {
      setOpen(false);
      onClear();
      inputRef.current?.blur();
      return;
    }
    setOpen(true);
    queueMicrotask(() => inputRef.current?.focus());
  };

  const toggleRef = useRef(toggle);

  useEffect(() => {
    toggleRef.current = toggle;
  });

  useEffect(() => {
    function onGlobalKeydown(event: KeyboardEvent): void {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k") return;
      if (!window.matchMedia(NAV_QUERY).matches) return;
      event.preventDefault();
      toggleRef.current();
    }
    window.addEventListener("keydown", onGlobalKeydown);
    return () => window.removeEventListener("keydown", onGlobalKeydown);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        title={t("searchAction")}
        className={ICON_BUTTON}
        aria-expanded={open}
        aria-label={t("searchAction")}
        onClick={toggle}
      >
        <Search size={16} aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute top-full right-0 z-30 mt-1.5 w-[min(26rem,calc(100vw-2rem))]">
          <div className="ui-overlay ui-anim-pop p-2">
            <div className="flex h-9 items-center gap-2 rounded-md border border-border px-2 ui-motion focus-within:border-ring focus-within:ring-2 focus-within:ring-ring">
              <Search size={15} className="shrink-0 text-text-secondary" aria-hidden="true" />
              <Input
                ref={inputRef}
                type="text"
                role="combobox"
                value={inputValue}
                aria-expanded={open}
                aria-controls={listboxId}
                aria-activedescendant={activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
                aria-autocomplete="list"
                autoComplete="off"
                aria-label={t("searchPlaceholder")}
                placeholder={t("searchPlaceholder")}
                className="h-full flex-1 rounded-none border-0 bg-transparent px-0 focus:border-transparent focus-visible:bg-transparent focus-visible:ring-0 hoverable:hover:bg-transparent"
                onChange={onChange}
                onFocus={onFocus}
                onKeyDown={(event) => onKeyDown(event.nativeEvent)}
                onCompositionStart={onCompositionStart}
                onCompositionEnd={onCompositionEnd}
              />
              <kbd className="shrink-0 rounded-md border border-border px-1 font-mono ui-meta">esc</kbd>
            </div>

            <div id={listboxId} role="listbox" className="mt-1.5 max-h-[24rem] overflow-y-auto overscroll-contain">
              <SearchStatus
                resultCount={results.length}
                pending={isPending}
                failure={failure}
                partial={partial}
                padding="compact"
              />
              <SearchResultList
                results={results}
                listboxId={listboxId}
                activeIndex={activeIndex}
                onHover={onHover}
                onSelect={onSelectIndex}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
