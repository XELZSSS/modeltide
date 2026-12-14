import type { ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { FOCUS_RING } from "@/client/components/ui/interactive-classes";
import { variants } from "@/client/components/ui/variants";

const tabButtonVariants = variants({
  base: `relative inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap ui-motion ${FOCUS_RING} disabled:pointer-events-none disabled:opacity-50`,
  variants: {
    active: {
      true: "bg-bg-card text-text-primary shadow-xs ring-1 ring-border",
      false: "text-text-secondary hoverable:hover:bg-bg-card/60 hoverable:hover:text-text-primary",
    },
    size: {
      sm: "h-10 px-3 ui-label md:h-7 md:px-2.5",
      md: "h-10 px-3.5 ui-label md:h-8 md:px-3",
    },
  },
});

export default function TabButton({
  active = false,
  size = "md",
  id,
  tabIndex,
  ariaControls,
  role = "tab",
  className,
  onClick,
  onIntent,
  children,
}: {
  active?: boolean;
  size?: "sm" | "md";
  id?: string;
  tabIndex?: number;
  ariaControls?: string;
  role?: "tab" | "radio";
  className?: string;
  onClick?: () => void;
  onIntent?: (active: boolean) => void;
  children?: ReactNode;
}) {
  const resolvedTabIndex = tabIndex ?? (role !== "tab" ? 0 : active ? 0 : -1);
  return (
    <button
      type="button"
      role={role}
      id={id}
      aria-controls={ariaControls}
      aria-selected={role === "tab" ? active : undefined}
      aria-checked={role === "radio" ? active : undefined}
      tabIndex={resolvedTabIndex}
      className={cn(tabButtonVariants({ active, size }), className)}
      onMouseEnter={() => onIntent?.(true)}
      onMouseLeave={() => onIntent?.(false)}
      onFocus={() => onIntent?.(true)}
      onBlur={() => onIntent?.(false)}
      onTouchStart={() => onIntent?.(true)}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
