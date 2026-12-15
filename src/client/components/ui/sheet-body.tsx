import { useRef, type ReactNode } from "react";
import { cn } from "@/client/utils/cn";
import { useOverflowShadow } from "@/client/hooks/use-overflow-shadow";

interface SheetBodyProps {
  className?: string;
  children: ReactNode;
}

export default function SheetBody({ className, children }: SheetBodyProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const { moreBelow, measure } = useOverflowShadow(bodyRef);

  return (
    <div className="relative">
      <div
        ref={bodyRef}
        className={cn("flex max-h-[70vh] flex-col gap-4 overflow-y-scroll p-4", className)}
        onScroll={measure}
      >
        {children}
      </div>
      {moreBelow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-8 rounded-b-none bg-linear-to-t from-popover to-transparent md:rounded-b-xl"
        />
      )}
    </div>
  );
}
