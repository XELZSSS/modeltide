import { useLocation } from "react-router";

export function usePathname(): string {
  return useLocation().pathname;
}
