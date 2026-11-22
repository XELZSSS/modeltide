import { useEffect, useState } from "react";
import { MOBILE_MAX_WIDTH_PX } from "@/shared/config/ui";

const MOBILE_QUERY = `(max-width: ${MOBILE_MAX_WIDTH_PX}px)`;

let media: MediaQueryList | undefined;

function mobileMedia(): MediaQueryList {
  media ??= window.matchMedia(MOBILE_QUERY);
  return media;
}

export function useDevice(): boolean {
  const [isMobile, setIsMobile] = useState(() => mobileMedia().matches);
  useEffect(() => {
    const query = mobileMedia();
    const update = (): void => setIsMobile(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return isMobile;
}
