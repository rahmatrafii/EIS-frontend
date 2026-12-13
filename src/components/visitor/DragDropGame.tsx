// src/components/visitor/DragDropGame.tsx
"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useState, useRef, useEffect, type DragEvent, type MouseEvent, type PointerEvent } from "react";
import { Check, Grip, MoveDown, X } from "lucide-react";
import type { DragDropConfig } from "@/types/admin.types";
import styles from "./lab.module.css";

// ─── Types ───────────────────────────────────────────────

interface DragDropGameProps {
  config: DragDropConfig;
  onComplete: (answers: string[]) => void;
}

interface TouchDrag {
  pointerId: number;
  itemId: string;
  source: HTMLButtonElement;
  startX: number;
  startY: number;
  clone?: HTMLButtonElement;
}

// ─── Helper: shuffle array ──────────────────────────────

function shuffleArray<T>(arr: readonly T[]): T[] {
  const shuffled = [...arr];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// ─── Component ──────────────────────────────────────────

export function DragDropGame({ config, onComplete }: DragDropGameProps) {
  const TOTAL_CORRECT = config.items.filter((i) => i.isCorrect).length;

  const [droppedItems, setDroppedItems] = useState<Set<string>>(new Set());
  const [shuffledItems, setShuffledItems] = useState<DragDropConfig["items"]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [shakingItem, setShakingItem] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<"correct" | "wrong" | null>(null);
  const [dropZoneActive, setDropZoneActive] = useState(false);

  const dropZoneRef = useRef<HTMLButtonElement>(null);
  const draggedRef = useRef<string | null>(null);
  const touchDragRef = useRef<TouchDrag | null>(null);
  const ignoreTapRef = useRef(false);
  const feedbackTimer = useRef<number | undefined>(undefined);

  // Initialize shuffled items
  useEffect(() => {
    const timer = window.setTimeout(() => setShuffledItems(shuffleArray(config.items)), 0);
    return () => window.clearTimeout(timer);
  }, [config.items]);

  // ─── Game Logic ──────────────────────────────────

  function handleProcessDrop(itemId: string) {
    const item = config.items.find(option => String(option.id) === itemId);
    if (!item || droppedItems.has(itemId)) return;

    setSelectedId(null);
    setFeedbackType(item.isCorrect ? "correct" : "wrong");
    setShakingItem(item.isCorrect ? null : itemId);
    window.clearTimeout(feedbackTimer.current);
    feedbackTimer.current = window.setTimeout(() => {
      setFeedbackType(null);
      setShakingItem(null);
    }, 500);

    if (!item.isCorrect) {
      setAnnouncement(`${item.label} belum tepat. ${droppedItems.size} dari ${TOTAL_CORRECT} benar.`);
      return;
    }

    const next = new Set(droppedItems).add(itemId);
    setDroppedItems(next);
    setAnnouncement(`${item.label} tepat. ${next.size} dari ${TOTAL_CORRECT} benar.`);
    if (next.size === TOTAL_CORRECT) onComplete([...next]);
  }

  function handleSelect(event: MouseEvent<HTMLButtonElement>, itemId: string, label: string) {
    if ((event.detail > 0 && ignoreTapRef.current)) return;

    const alreadySelected = itemId === selectedId;
    setSelectedId(alreadySelected ? null : itemId);
    setAnnouncement(alreadySelected ? "Pilihan dibatalkan." : `${label} dipilih. Aktifkan target untuk menempatkan item.`);

    // Keyboard activation moves directly to the target. Pointer users can tap it.
    if (!alreadySelected && event.detail === 0) dropZoneRef.current?.focus();
  }

  // ─── Desktop Drag & Drop ─────────────────────────

  function handleDragStart(e: DragEvent<HTMLButtonElement>, itemId: string) {
    draggedRef.current = itemId;
    e.dataTransfer.setData("text/plain", itemId);
    e.currentTarget.dataset.dragging = "true";
  }

  function handleDragEnd(e: DragEvent<HTMLButtonElement>) {
    delete e.currentTarget.dataset.dragging;
    draggedRef.current = null;
    setDropZoneActive(false);
  }

  function handleDragOver(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDropZoneActive(true);
  }

  function handleDragLeave() {
    setDropZoneActive(false);
  }

  function handleDrop(e: DragEvent<HTMLButtonElement>) {
    e.preventDefault();
    setDropZoneActive(false);
    const itemId = draggedRef.current;
    if (itemId) {
      handleProcessDrop(itemId);
    }
  }

  function isOverDropZone(x: number, y: number) {
    const rect = dropZoneRef.current?.getBoundingClientRect();
    return !!rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
  }

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>, itemId: string) {
    if (!event.isPrimary) return;
    ignoreTapRef.current = false;
    if (event.pointerType !== "touch") return;

    touchDragRef.current = {
      pointerId: event.pointerId, itemId, source: event.currentTarget,
      startX: event.clientX, startY: event.clientY,
    };
  }

  function handlePointerMove(event: PointerEvent<HTMLButtonElement>) {
    const drag = touchDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.clone) {
      if (Math.hypot(dx, dy) < 8) return;

      const rect = drag.source.getBoundingClientRect();
      const clone = drag.source.cloneNode(true) as HTMLButtonElement;
      clone.inert = true;
      clone.classList.add(styles.dragGhost);
      Object.assign(clone.style, {
        position: "fixed", left: `${rect.left}px`, top: `${rect.top}px`,
        width: `${rect.width}px`, height: `${rect.height}px`,
        zIndex: "100", opacity: "0.8", pointerEvents: "none",
      });
      document.body.appendChild(clone);
      drag.clone = clone;
      drag.source.style.opacity = "0.3";
      ignoreTapRef.current = true;
    }

    drag.clone.style.transform = `translate(${dx}px, ${dy}px)`;
    setDropZoneActive(isOverDropZone(event.clientX, event.clientY));
  }

  function handlePointerEnd(event: PointerEvent<HTMLButtonElement>) {
    const drag = touchDragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    if (drag.clone) {
      drag.clone.remove();
      drag.source.style.opacity = "";
      if (event.type === "pointerup" && isOverDropZone(event.clientX, event.clientY)) {
        handleProcessDrop(drag.itemId);
      }
    }
    touchDragRef.current = null;
    setDropZoneActive(false);
  }

  useEffect(() => {
    return () => {
      touchDragRef.current?.clone?.remove();
      window.clearTimeout(feedbackTimer.current);
    };
  }, []);

  const targetLabel = config.target.label || "Zona tujuan";

  return (
    <>
      <div className={styles.progress}>
        <span>{droppedItems.size} / {TOTAL_CORRECT} item tepat</span>
        <progress aria-label="Item tepat" max={TOTAL_CORRECT} value={droppedItems.size} />
      </div>
      <h2>Tempatkan item yang tepat</h2>
      <p className={styles.hint}>Geser ke tujuan, atau pilih item lalu tekan tujuan.</p>
      <p role="status" className={styles.feedback} data-error={feedbackType === "wrong"}>{announcement}</p>

      <div className={styles.dragLayout}>
        <button
          type="button"
          ref={dropZoneRef}
          className={styles.target}
          aria-label={`Tempatkan item di ${targetLabel}`}
          data-ready={dropZoneActive || selectedId !== null}
          data-state={feedbackType ?? undefined}
          onClick={() => {
            if (selectedId !== null) handleProcessDrop(selectedId);
            else setAnnouncement("Pilih item terlebih dahulu.");
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {config.target.imageUrl ? (
            <MediaImage width={96} height={96} src={config.target.imageUrl} alt="" className={styles.targetPhoto} />
          ) : (
            <span className={styles.targetIcon}>
              {feedbackType === "wrong" ? <X aria-hidden="true" /> : feedbackType === "correct" ? <Check aria-hidden="true" /> : <MoveDown aria-hidden="true" />}
            </span>
          )}
          <span>{targetLabel}</span>
        </button>

        <div className={styles.itemGrid} role="group" aria-label="Item yang dapat dipilih">
          {shuffledItems.map(item => {
            const id = String(item.id);
            const dropped = droppedItems.has(id);
            return (
              <button
                key={item.id}
                type="button"
                disabled={dropped}
                aria-pressed={selectedId === id}
                draggable={!dropped}
                className={styles.dragChoice}
                data-state={dropped ? "correct" : shakingItem === id ? "wrong" : undefined}
                onClick={event => handleSelect(event, id, item.label)}
                onDragStart={event => handleDragStart(event, id)}
                onDragEnd={handleDragEnd}
                onPointerDown={event => handlePointerDown(event, id)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
              >
                {item.imageUrl
                  ? <MediaImage width={56} height={56} className={styles.itemPhoto} src={item.imageUrl} alt="" />
                  : dropped ? <Check aria-hidden="true" size={20} /> : <Grip aria-hidden="true" size={20} />}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
