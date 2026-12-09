"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

interface ModalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  labelledBy: string;
  describedBy?: string;
  isBusy?: boolean;
  className?: string;
  children: ReactNode;
}

export function ModalDialog({
  isOpen, onClose, labelledBy, describedBy, isBusy, className, children,
}: ModalDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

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
      className={cn("admin-dialog m-auto max-h-[90dvh] w-[calc(100%-1.5rem)] overflow-auto rounded-2xl bg-transparent p-0", className)}
      onCancel={event => {
        event.preventDefault();
        if (!isBusy) onClose();
      }}
    >
      {children}
    </dialog>
  );
}
