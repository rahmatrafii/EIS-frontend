"use client";

import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { motion } from "framer-motion";
import { X } from "lucide-react";
import { slideUp } from "@/lib/animations";

interface MediaBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  customHeader?: ReactNode;
  children: ReactNode;
}

function isBackdropPointer(event: PointerEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if ("closedBy" in HTMLDialogElement.prototype || event.target !== dialog) return false;

  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function MediaBottomSheet({ isOpen, onClose, title, customHeader, children }: MediaBottomSheetProps) {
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
      aria-labelledby={customHeader ? undefined : titleId}
      aria-label={customHeader ? title : undefined}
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
      className="fixed inset-x-0 bottom-0 top-auto mx-auto my-0 w-full max-w-container-max overflow-hidden overscroll-contain border-0 bg-transparent p-0 backdrop:overflow-hidden backdrop:overscroll-contain backdrop:bg-on-background/40 backdrop:backdrop-blur-sm sm:max-w-2xl sm:px-3"
    >
      {isOpen && (
        <motion.div
          variants={slideUp}
          initial="hidden"
          animate="visible"
          className="flex w-full max-h-[min(90dvh,48rem)] flex-col overflow-hidden rounded-t-3xl border-t border-outline-variant/10 bg-gradient-to-b from-white to-surface-container-low shadow-[0_-8px_32px_rgba(0,0,0,0.12)]"
        >
          <div aria-hidden="true" className="flex w-full shrink-0 justify-center pt-4 pb-2">
            <div className="h-1.5 w-12 rounded-full bg-outline-variant" />
          </div>

          {customHeader ?? (
            <div className="flex shrink-0 items-start justify-between gap-3 px-edge-margin pb-2">
              <h1 id={titleId} className="min-w-0 flex-1 text-balance [overflow-wrap:anywhere] text-heading-md text-on-surface">
                {title}
              </h1>
              <form method="dialog" className="shrink-0">
                <button
                  type="submit"
                  autoFocus
                  aria-label="Tutup"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full bg-surface-container-high text-on-surface transition-colors hover:bg-surface-variant active:scale-95"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              </form>
            </div>
          )}

          <div className="min-h-0 w-full overflow-y-auto overscroll-contain px-edge-margin pb-visitor-safe">
            {children}
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
