import { FOCUS_RING } from "./interactive-classes";

const BUTTON_BASE = `inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap ui-press ui-motion focus-visible:border-ring ${FOCUS_RING} disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0`;

const BUTTON_VARIANT_CLASSES = {
  primary:
    "border border-transparent bg-primary text-primary-foreground shadow-xs [--press-text:var(--accent-contrast)] hoverable:hover:bg-primary/90 active:bg-primary/80",
  secondary:
    "border border-border bg-secondary text-text-primary hoverable:hover:bg-secondary/70 active:bg-secondary/60",
  outline:
    "border border-border bg-bg-card text-text-primary hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary active:bg-surface-hover",
  danger:
    "border border-transparent bg-destructive text-primary-foreground shadow-xs hoverable:hover:bg-destructive/90 active:bg-destructive/80",
  ghost:
    "text-text-secondary hoverable:hover:bg-surface-hover hoverable:hover:text-text-primary active:bg-surface-hover",
} as const;

const BUTTON_SIZE_CLASSES = {
  sm: "h-9 px-3 ui-label md:h-8 md:px-3",
  md: "h-10 px-4 ui-label md:h-9",
  icon: "size-10 md:size-8",
} as const;

export type ButtonVariant = keyof typeof BUTTON_VARIANT_CLASSES;
export type ButtonSize = keyof typeof BUTTON_SIZE_CLASSES;

export function buttonVariants(props?: { variant?: ButtonVariant; size?: ButtonSize }): string {
  const { variant = "ghost", size = "sm" } = props ?? {};
  return `${BUTTON_BASE} ${BUTTON_VARIANT_CLASSES[variant]} ${BUTTON_SIZE_CLASSES[size]}`;
}
