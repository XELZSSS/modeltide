import { createPortal } from "react-dom";
import type { ReactNode } from "react";
import { useSheetLock } from "./use-sheet-lock";

interface SheetProps {
  open: boolean;
  onClose: () => void;
  label?: string;
  children: ReactNode;
}

export default function Sheet({ open, onClose, label, children }: SheetProps) {
  useSheetLock(open, onClose);

  if (!open) return null;

  return createPortal(
    <>
      {/* Scrim click-to-close; Escape key handling lives in useSheetLock. */}
      <div className="fixed inset-0 z-40 bg-scrim" aria-hidden="true" onClick={onClose} />
      <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center md:items-center">
        <div
          data-sheet-panel=""
          role="dialog"
          aria-modal="true"
          aria-label={label}
          tabIndex={-1}
          className="pointer-events-auto w-full max-w-md ui-overlay rounded-b-none pb-[env(safe-area-inset-bottom,0px)] focus:outline-none md:rounded-b-xl md:pb-0"
        >
          {children}
        </div>
      </div>
    </>,
    document.body,
  );
}
