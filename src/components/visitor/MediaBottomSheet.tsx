"use client";

import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./media-sheet.module.css";

interface MediaBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

function isBackdropPointer(event: PointerEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if ("closedBy" in HTMLDialogElement.prototype || event.target !== dialog) return false;

  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function MediaBottomSheet({ isOpen, onClose, title, subtitle, children }: MediaBottomSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;

    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={(event) => {
        if (isOpen && !event.currentTarget.open) onClose();
      }}
      onPointerDown={(event) => {
        pressedBackdrop.current = isBackdropPointer(event);
      }}
      onPointerUp={(event) => {
        if (pressedBackdrop.current && isBackdropPointer(event)) event.currentTarget.close();
        pressedBackdrop.current = false;
      }}
      className={styles.dialog}
    >
      {isOpen && (
        <div className={styles.surface}>
          <header className={styles.header}>
            <div className="min-w-0">
              <h2 id={titleId}>{title}</h2>
              {subtitle && <p className={styles.muted}>{subtitle}</p>}
            </div>
            <form method="dialog" className="shrink-0">
              <button type="submit" autoFocus aria-label="Tutup" className={styles.round}>
                <X aria-hidden="true" size={20} />
              </button>
            </form>
          </header>
          <div className={styles.body}>{children}</div>
        </div>
      )}
    </dialog>
  );
}
