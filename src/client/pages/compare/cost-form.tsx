import { useMemo, useRef, useState } from "react";
import { formatDollar } from "@/shared/utils";
import Input from "@/client/components/ui/input";
import { useTranslation } from "@/client/i18n";
import { COST_FIELDS, isCostFieldInput, type CostFieldId, type CostInputState } from "./cost-inputs";
import { costFieldApplies } from "@/shared/scenario";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { cn } from "@/client/utils/cn";
import { Check, ChevronDown } from "@/client/components/ui/icons";
import { useClickOutside } from "@/client/hooks/use-click-outside";

interface CostFieldDef {
  id: CostFieldId;
  value: string;
  onChange: (v: string) => void;
  label: string;
  unit?: string;
  options?: readonly { value: string; label: string }[];
}

interface CostSelectProps {
  id: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (value: string) => void;
}

function CostSelect({ id, label, value, options, onChange }: CostSelectProps) {
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useClickOutside(root, () => setOpen(false));

  const choose = (next: string): void => {
    onChange(next);
    setOpen(false);
    trigger.current?.focus();
  };

  return (
    <div ref={root} className="relative shrink-0">
      <button
        ref={trigger}
        type="button"
        id={id}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          "flex h-9 w-44 max-w-full items-center justify-between gap-2 rounded-md border border-border bg-bg-card px-3 text-left ui-body ui-motion md:h-8",
          FOCUS_RING,
        )}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="min-w-0 truncate">{options.find((option) => option.value === value)?.label ?? value}</span>
        <ChevronDown size={14} aria-hidden="true" className="shrink-0 text-text-secondary" />
      </button>
      {open && (
        <div
          className="absolute top-full left-0 z-30 mt-1.5 w-max max-w-64 ui-overlay min-w-full ui-anim-pop p-1"
          role="menu"
          tabIndex={-1}
          aria-label={label}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              trigger.current?.focus();
            }
          }}
        >
          {options.map((option) => (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={option.value === value}
              className={cn(
                "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left whitespace-nowrap ui-motion",
                option.value === value
                  ? "bg-selected text-text-primary"
                  : "text-text-secondary hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary",
              )}
              onClick={() => choose(option.value)}
            >
              <span className="ui-body">{option.label}</span>
              {option.value === value && <Check size={14} aria-hidden="true" className="shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface CostFormProps {
  state: CostInputState;
  avgCost?: number | null;
  creators: ReadonlySet<string>;
}

export default function CostForm({ state, avgCost, creators }: CostFormProps) {
  const { t } = useTranslation();

  const fields = useMemo<CostFieldDef[]>(
    () =>
      COST_FIELDS.filter((def) => costFieldApplies(def.id, creators)).map((def) => ({
        id: def.id,
        value: state.values[def.id],
        onChange: (v: string) => state.setField(def.id, v),
        label: t(def.labelKey),
        unit: def.unit,
        options: def.options?.map((option) => ({ value: option.value, label: t(option.labelKey) })),
      })),
    [state, t, creators],
  );

  return (
    <>
      {fields.map((field) => {
        const valid = field.options != null || isCostFieldInput(field.value);
        return (
          <div key={field.id} className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
            {field.options ? (
              <CostSelect
                id={`cost-${field.id}`}
                label={field.label}
                value={field.value}
                options={field.options}
                onChange={field.onChange}
              />
            ) : (
              <Input
                id={`cost-${field.id}`}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                className="w-24 shrink-0 sm:w-28"
                value={field.value}
                placeholder={field.label}
                aria-label={field.unit ? `${field.label} (${field.unit})` : field.label}
                ariaInvalid={!valid}
                aria-describedby={!valid ? `cost-${field.id}-error` : undefined}
                onChange={(value) => field.onChange(value)}
              />
            )}
            <label htmlFor={`cost-${field.id}`} className="min-w-0 cursor-text ui-caption">
              {field.unit ? `${field.label} (${field.unit})` : field.label}
            </label>
            {!valid && (
              <p id={`cost-${field.id}-error`} className="w-full ui-caption text-destructive">
                {t("invalidCostValue")}
              </p>
            )}
          </div>
        );
      })}
      {avgCost !== undefined && (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="ui-body-secondary">{t("estimatedMonthlyCost")}:</span>
          <span className="ui-mono-value font-semibold">
            {avgCost == null ? t("notAvailable") : formatDollar(avgCost, t)}
          </span>
          <span className="ui-caption">{t("perModelAvg")}</span>
        </div>
      )}
    </>
  );
}
