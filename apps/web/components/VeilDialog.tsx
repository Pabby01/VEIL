"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

export interface VeilDialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Accessible native HTML `<dialog>` modal following Modern Web Guidance:
 * uses `showModal()`, `aria-labelledby`, backdrop dismissal, and `returnValue` cleanup.
 */
export function VeilDialog({ open, title, onClose, children }: VeilDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.returnValue = "";
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      dialog.returnValue = "";
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          dialogRef.current?.close();
        }
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <h2 id={titleId} style={{ fontSize: 20, fontWeight: 700 }}>
            {title}
          </h2>
          <button
            type="button"
            className="veil-btn veil-btn-secondary"
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13 }}
            onClick={() => dialogRef.current?.close()}
            aria-label="Close dialog"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
