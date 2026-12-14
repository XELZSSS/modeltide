import { FOCUS_RING } from "./interactive-classes";
import { variants } from "./variants";

export const buttonVariants = variants({
  base: `inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap ui-press ui-motion focus-visible:border-ring ${FOCUS_RING} disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0`,
  variants: {
    variant: {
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
    },
    size: {
      sm: "h-9 px-3 ui-label md:h-8 md:px-3",
      md: "h-10 px-4 ui-label md:h-9",
      icon: "size-10 md:size-8",
    },
  },
  defaults: { variant: "ghost", size: "sm" },
});

export type ButtonVariant = "primary" | "secondary" | "outline" | "danger" | "ghost";
export type ButtonSize = "sm" | "md" | "icon";
