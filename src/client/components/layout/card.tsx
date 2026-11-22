import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/client/utils/cn";

export default function Card({ className, ...rest }: ComponentPropsWithoutRef<"div">) {
  return <div {...rest} className={cn("ui-card", className)} />;
}
