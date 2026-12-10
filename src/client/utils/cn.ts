import { extendTailwindMerge, type ClassNameValue } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      tracking: [{ tracking: ["text", "title", "display"] }],
      // ui-* type roles set font-size (see styles/utilities.css); registering them makes
      // cn("ui-label", "ui-caption") deterministic instead of emitting both classes.
      "font-size": [
        "ui-display",
        "ui-page-title",
        "ui-page-title-compact",
        "ui-section-title",
        "ui-card-title",
        "ui-body",
        "ui-body-secondary",
        "ui-caption",
        "ui-meta",
        "ui-label",
        "ui-metric",
        "ui-mono-value",
        "ui-table-header",
      ],
    },
  },
});

export function cn(...inputs: ClassNameValue[]): string {
  return twMerge(inputs);
}
