import { extendTailwindMerge, type ClassNameValue } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: { classGroups: { tracking: [{ tracking: ["text", "title", "display"] }] } },
});

export function cn(...inputs: ClassNameValue[]): string {
  return twMerge(inputs);
}
