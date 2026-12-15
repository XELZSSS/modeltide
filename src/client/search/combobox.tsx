import { useRef, type ReactNode } from "react";
import { Search, X } from "@/client/components/ui/icons";
import { cn } from "@/client/utils/cn";
import Input from "@/client/components/ui/input";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { useTranslation } from "@/client/i18n";
import type { ComboboxController } from "./use-combobox";
import { usePanelFit } from "./use-panel-fit";
import { useOverflowShadow } from "@/client/hooks/use-overflow-shadow";

interface ComboboxProps {
  controller: ComboboxController;
  status?: string;
  className?: string;
  renderStatus?: ReactNode;
  children?: ReactNode;
}

export default function Combobox({ controller, status, className, renderStatus, children }: ComboboxProps) {
  const { t } = useTranslation();
  const {
    containerRef,
    inputRef,
    listRef,
    inputId,
    listboxId,
    statusId,
    inputValue,
    canSearch,
    isOpen,
    activeIndex,
    onChange,
    onFocus,
    onBlur,
    onKeyDown,
    onCompositionStart,
    onCompositionEnd,
    onClear,
  } = controller;

  const panelBody = useRef<HTMLDivElement>(null);
  const { moreBelow, measure: measurePanel } = useOverflowShadow(panelBody);
  const { panelStyle } = usePanelFit({
    isOpen: () => isOpen,
    canSearch: () => canSearch,
    inputRef,
  });

  const clearClasses = cn(
    `shrink-0 rounded-md p-1 text-text-secondary ui-motion ${FOCUS_RING} hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary`,
    !inputValue && "pointer-events-none invisible",
  );

  return (
    <div ref={containerRef} className={cn("relative w-full max-w-full min-w-0 sm:w-72", className)}>
      <label htmlFor={inputId} className="sr-only">
        {t("searchPlaceholder")}
      </label>
      <div className="flex h-10 max-w-full ui-card min-w-0 items-center gap-2 px-3 ui-motion focus-within:border-ring focus-within:ring-2 focus-within:ring-ring md:h-9">
        <Search size={16} className="shrink-0 text-text-secondary" aria-hidden="true" />
        <Input
          ref={inputRef}
          id={inputId}
          type="text"
          value={inputValue}
          role="combobox"
          aria-expanded={isOpen && canSearch}
          aria-controls={isOpen && canSearch ? listboxId : undefined}
          aria-activedescendant={activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-describedby={statusId}
          autoComplete="off"
          placeholder={t("searchPlaceholder")}
          className="h-full flex-1 rounded-none border-0 bg-transparent px-0 focus:border-transparent focus-visible:bg-transparent focus-visible:ring-0 hoverable:hover:bg-transparent"
          onChange={onChange}
          onFocus={onFocus}
          onBlur={onBlur}
          onKeyDown={(event) => onKeyDown(event.nativeEvent)}
          onCompositionStart={onCompositionStart}
          onCompositionEnd={onCompositionEnd}
        />
        <button
          type="button"
          aria-label={t("clear")}
          aria-hidden={inputValue ? undefined : true}
          tabIndex={inputValue ? 0 : -1}
          className={clearClasses}
          onClick={onClear}
        >
          <X size={14} className="text-text-secondary" />
        </button>
      </div>

      {isOpen && canSearch && (
        <div className="absolute top-full right-0 left-0 z-20 mt-1.5 sm:right-0 sm:left-auto sm:w-72 sm:max-w-[calc(100vw-2rem)]">
          <div
            ref={panelBody}
            className="max-h-[28rem] ui-overlay overflow-y-scroll overscroll-contain"
            style={panelStyle}
            onScroll={measurePanel}
          >
            <div className="p-1.5">
              {renderStatus}
              <div id={listboxId} ref={listRef} role="listbox">
                {children}
              </div>
            </div>
          </div>
          {moreBelow && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-xl bg-linear-to-t from-popover to-transparent"
            />
          )}
        </div>
      )}
      <output id={statusId} aria-live="polite" aria-atomic="true" className="sr-only">
        {isOpen && canSearch ? status : ""}
      </output>
    </div>
  );
}
