import type { ComponentPropsWithoutRef } from "react";
import { cn } from "@/client/utils/cn";
import { buttonVariants, type ButtonSize, type ButtonVariant } from "@/client/components/ui/button-variants";

interface ButtonProps extends ComponentPropsWithoutRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export default function Button({ variant = "ghost", size = "sm", className, ...rest }: ButtonProps) {
  return <button type="button" {...rest} className={cn(buttonVariants({ variant, size }), className)} />;
}
