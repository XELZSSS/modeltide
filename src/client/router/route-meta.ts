import type { ComponentType } from "react";
import type { QueryClient } from "@tanstack/react-query";
import type { TranslationKey } from "@/shared/i18n";

export type NavGroup = "primary" | "secondary";

export interface Prefetchable {
  prefetch: (client: QueryClient) => Promise<unknown>;
}

export interface NavIconProps {
  size?: number | string;
  className?: string;
  "aria-hidden"?: boolean | "true" | "false";
}

interface RouteNav {
  group: NavGroup;
  labelKey: TranslationKey;
  icon: ComponentType<NavIconProps>;
  activePrefixes?: readonly string[];
}

export interface RouteHandle {
  titleKey?: TranslationKey;
  nav?: RouteNav;
  prefetch?: readonly Prefetchable[];
  load?: () => Promise<unknown>;
}
