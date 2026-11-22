import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useSheetLock } from "./use-sheet-lock";
import { MOTION_FAST_MS } from "@/client/motion";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  children: ReactNode;
}

export default function Sheet({ open, onClose, label, children }: SheetProps) {
  useSheetLock(open, onClose);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (open) return;
    const timer = setTimeout(() => setLeaving(false), MOTION_FAST_MS);
    return () => clearTimeout(timer);
  }, [open]);

  if (!open && !leaving) return null;

  const motion = leaving ? "ui-sheet-leave-active ui-sheet-leave-to" : "ui-sheet-enter-active";

  return createPortal(
    <>
      <div className={`fixed inset-0 z-40 bg-scrim ${motion}`} aria-hidden="true" onClick={onClose} />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center md:items-center">
        <div
          data-sheet-panel=""
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          className={`pointer-events-auto w-full max-w-md ui-overlay rounded-b-none pb-[env(safe-area-inset-bottom,0px)] focus:outline-none md:rounded-b-xl md:pb-0 ${motion}`}
        >
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}
