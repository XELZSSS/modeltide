import { useEffect, useState } from "react";
import LoadingDots from "@/client/components/ui/loading-dots";
import { MOTION_FAST_MS } from "@/client/motion";

export default function DelayedDots() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), MOTION_FAST_MS);
    return () => clearTimeout(timer);
  }, []);

  return visible ? <LoadingDots className="text-text-tertiary" /> : null;
}
