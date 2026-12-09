import type { ComponentPropsWithoutRef, MouseEvent, ReactNode } from "react";
import { navigate } from "@/client/router/navigation";
import { isInternalHref } from "@/shared/utils/url";

interface SafeLinkProps extends Omit<ComponentPropsWithoutRef<"a">, "href" | "onClick"> {
  href: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  children?: ReactNode;
}

export default function SafeLink({ href, onClick, children, ...rest }: SafeLinkProps) {
  function handleClick(event: MouseEvent<HTMLAnchorElement>): void {
    onClick?.(event);
    if (event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const anchor = event.currentTarget;
    if (anchor.target && anchor.target !== "_self") return;
    if (anchor.hasAttribute("download")) return;
    if (!isInternalHref(href, window.location.origin)) return;
    event.preventDefault();
    navigate(href);
  }

  return (
    <a {...rest} href={href} onClick={handleClick}>
      {children}
    </a>
  );
}
