import { useMemo } from "react";
import { NAV_ENTRIES, type NavEntry } from "@/client/router/nav-items";
import { usePathname } from "@/client/router/navigation";
import { useTranslation } from "@/client/i18n";

interface NavItem {
  path: string;
  group: NavEntry["group"];
  label: string;
  icon: NavEntry["icon"];
  activePrefixes?: readonly string[];
}

interface NavItems {
  all: NavItem[];
  primary: NavItem[];
  more: NavItem[];
  isActive: (item: NavItem) => boolean;
}

export function useNavItems(): NavItems {
  const { t } = useTranslation();
  const pathname = usePathname();

  const all = useMemo(
    () =>
      NAV_ENTRIES.map((entry): NavItem => ({
        path: entry.path,
        group: entry.group,
        label: t(entry.labelKey),
        icon: entry.icon,
        activePrefixes: entry.activePrefixes,
      })),
    [t],
  );

  const isActive = (item: NavItem): boolean =>
    pathname === item.path || (item.activePrefixes?.some((prefix) => pathname.startsWith(prefix)) ?? false);

  return {
    all,
    primary: all.filter((item) => item.group === "primary"),
    more: all.filter((item) => item.group === "secondary"),
    isActive,
  };
}
