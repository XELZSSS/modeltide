import { forwardRef, type ChangeEvent, type ComponentPropsWithoutRef } from "react";
import { cn } from "@/client/utils/cn";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";

interface InputProps extends Omit<ComponentPropsWithoutRef<"input">, "value" | "onChange"> {
  value?: string;
  onChange?: (value: string) => void;
  ariaInvalid?: boolean;
}

const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { value, onChange, className, ariaInvalid, ...rest },
  ref,
) {
  const invalid = ariaInvalid === true;

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange?.(event.currentTarget.value);
  }

  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      {...rest}
      value={value}
      onChange={handleChange}
      className={cn(
        "h-9 max-w-full min-w-0 rounded-md border border-border bg-bg-card px-3 ui-body ui-motion outline-none placeholder:text-text-tertiary md:h-8",
        `focus-visible:border-ring hoverable:hover:border-text-tertiary/50 ${FOCUS_RING}`,
        "disabled:bg-secondary/60 disabled:opacity-50",
        invalid && "border-destructive/60 bg-destructive/5 ring-2 ring-destructive",
        className,
      )}
    />
  );
});

export default Input;
