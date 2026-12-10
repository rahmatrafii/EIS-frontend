"use client";

import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  isBusy?: boolean;
  dismissOnBackdrop?: boolean;
  className?: string;
  children: ReactNode;
}

function isOutsideDialog(event: PointerEvent<HTMLDialogElement>) {
  const dialog = event.currentTarget;
  if (event.target !== dialog || "closedBy" in HTMLDialogElement.prototype) return false;

  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function ModalDialog({
  isOpen, onClose, labelledBy, describedBy, isBusy, dismissOnBackdrop, className, children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const lightDismiss = dismissOnBackdrop && !isBusy;

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog || !isOpen) return;
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={isBusy}
      closedby={lightDismiss ? "any" : undefined}
      className={cn("admin-dialog m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-auto rounded-2xl bg-transparent p-0", className)}
      onCancel={event => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
      onPointerDown={lightDismiss ? event => { pressedBackdrop.current = isOutsideDialog(event); } : undefined}
      onPointerUp={lightDismiss ? event => {
        const dismiss = pressedBackdrop.current && isOutsideDialog(event);
        pressedBackdrop.current = false;
        if (dismiss) onClose();
      } : undefined}
      onPointerCancel={() => { pressedBackdrop.current = false; }}
    >
      {children}
    </dialog>
  );
}
