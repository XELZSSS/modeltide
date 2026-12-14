import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/client/utils/cn";

export default function SegmentedGroup({ className, ...rest }: ComponentPropsWithoutRef<"div">) {
  return (
    <div
      {...rest}
      className={cn(
        "inline-flex max-w-full items-center gap-0.5 rounded-lg border border-border bg-muted p-[3px]",
        className,
      )}
    />
  );
}
