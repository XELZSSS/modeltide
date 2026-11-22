import { useMemo } from "react";
import { formatDollar } from "@/shared/utils";
import Input from "@/client/components/ui/input";
import { useTranslation } from "@/client/i18n";
import { COST_FIELDS, isCostFieldInput, type CostFieldId, type CostInputState } from "./cost-inputs";

interface CostFieldDef {
  id: CostFieldId;
  value: string;
  onChange: (v: string) => void;
  label: string;
  unit?: string;
}

interface CostFormProps {
  state: CostInputState;
  avgCost?: number | null;
}

export default function CostForm({ state, avgCost }: CostFormProps) {
  const { t } = useTranslation();

  const fields = useMemo<CostFieldDef[]>(
    () =>
      COST_FIELDS.map((def) => ({
        id: def.id,
        value: state.values[def.id],
        onChange: (v: string) => state.setField(def.id, v),
        label: t(def.labelKey),
        unit: def.unit,
      })),
    [state, t],
  );

  return (
    <>
      {fields.map((field) => {
        const valid = isCostFieldInput(field.value);
        return (
          <div key={field.id} className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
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
