import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/client/utils/cn";

export default function Badge({ className, ...rest }: ComponentPropsWithoutRef<"span">) {
  return (
    <span
      {...rest}
      className={cn(
        "inline-flex w-fit max-w-full shrink-0 items-center gap-1 overflow-hidden rounded-md border border-transparent bg-secondary px-2 py-0.5 ui-caption font-medium whitespace-nowrap ui-motion",
        className,
      )}
    />
  );
}
