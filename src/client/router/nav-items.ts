import { Award, Home, Megaphone, Newspaper } from "@/client/components/ui/icons";
import type { ComponentType } from "react";
import type { NavGroup, NavIconProps } from "./route-meta";
import type { TranslationKey } from "@/shared/i18n";
import { PATHS } from "./paths";

export interface NavEntry {
  path: string;
  group: NavGroup;
  labelKey: TranslationKey;
  icon: ComponentType<NavIconProps>;
  activePrefixes?: readonly string[];
}

export const NAV_ENTRIES: readonly NavEntry[] = [
  { path: PATHS.home, group: "primary", labelKey: "home", icon: Home },
  {
    path: PATHS.rankings,
    group: "primary",
    labelKey: "rankings",
    icon: Award,
    activePrefixes: [PATHS.modelDetailPrefix, PATHS.compare, PATHS.priceCompare],
  },
  { path: PATHS.releases, group: "secondary", labelKey: "navReleases", icon: Megaphone },
  { path: PATHS.news, group: "secondary", labelKey: "aiNews", icon: Newspaper },
];
