"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { ModalDialog } from "@/components/ui/ModalDialog";
import styles from "./media-sheet.module.css";

interface VisitorConfirmDialogProps {
  isOpen: boolean;
  title: string;
  description: string;
  icon: LucideIcon;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function VisitorConfirmDialog({
  isOpen, title, description, icon: Icon, confirmLabel, cancelLabel = "Batal", danger, onConfirm, onClose,
}: VisitorConfirmDialogProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const descriptionId = `${id}-description`;

  return (
    <ModalDialog
      isOpen={isOpen}
      onClose={onClose}
      labelledBy={titleId}
      describedBy={descriptionId}
      className={styles.confirmation}
      dismissOnBackdrop
    >
      <div className="p-6 text-center">
        <div className={styles.confirmationIcon} data-danger={danger || undefined}>
          <Icon aria-hidden="true" className="size-7" />
        </div>
        <h2 id={titleId} className="mb-2 font-plus-jakarta-sans text-lg font-bold text-on-surface">{title}</h2>
        <p id={descriptionId} className="mb-6 text-sm leading-relaxed text-on-surface-variant">{description}</p>
        <div className="grid gap-2.5">
          <Button
            type="button"
            autoFocus
            size="lg"
            variant="secondary"
            onClick={onClose}
            className="rounded-full font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            size="lg"
            variant={danger ? "danger" : "primary"}
            data-danger={danger || undefined}
            onClick={() => {
              onClose();
              onConfirm();
            }}
            className="rounded-full font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </ModalDialog>
  );
}
