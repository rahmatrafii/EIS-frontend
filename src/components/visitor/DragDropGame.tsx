// src/components/visitor/DragDropGame.tsx
"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useState, useRef, useEffect, type DragEvent, type MouseEvent, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, Beaker, Trophy, Info, Lightbulb, CheckCircle2, XCircle } from "lucide-react";
import { cn } from "@/lib/cn";
import type { DragDropConfig } from "@/types/admin.types";

// ─── Types ───────────────────────────────────────────────

interface DragDropGameProps {
  exhibitName: string;
  config: DragDropConfig;
  onComplete: (answers: string[]) => void;
  onBack: () => void;
  resultActions: ReactNode;
}

type GamePhase = "playing" | "result";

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

export function DragDropGame({ config, onComplete, onBack, resultActions }: DragDropGameProps) {
  const TOTAL_CORRECT = config.items.filter((i) => i.isCorrect).length;

  const [phase, setPhase] = useState<GamePhase>("playing");
  const [droppedItems, setDroppedItems] = useState<Set<string>>(new Set());
  const [shuffledItems, setShuffledItems] = useState<DragDropConfig["items"]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [shakingItem, setShakingItem] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<"correct" | "wrong" | null>(null);
  const [dropZoneActive, setDropZoneActive] = useState(false);

  const dropZoneRef = useRef<HTMLButtonElement>(null);
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  const draggedRef = useRef<string | null>(null);
  const touchDragRef = useRef<TouchDrag | null>(null);
  const ignoreTapRef = useRef(false);
  const feedbackTimer = useRef<number | undefined>(undefined);
  const completionTimer = useRef<number | undefined>(undefined);

  // Initialize shuffled items
  useEffect(() => {
    const timer = window.setTimeout(() => setShuffledItems(shuffleArray(config.items)), 0);
    return () => window.clearTimeout(timer);
  }, [config.items]);

  // ─── Game Logic ──────────────────────────────────

  function handleProcessDrop(itemId: string) {
    const item = config.items.find(option => String(option.id) === itemId);
    if (!item || droppedItems.has(itemId) || completionTimer.current !== undefined) return;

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
    if (next.size === TOTAL_CORRECT) {
      completionTimer.current = window.setTimeout(() => {
        setPhase("result");
        onComplete([...next]);
      }, 1000);
    }
  }

  function handleSelect(event: MouseEvent<HTMLButtonElement>, itemId: string, label: string) {
    if ((event.detail > 0 && ignoreTapRef.current) || completionTimer.current !== undefined) return;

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
    const target = e.currentTarget;
    setTimeout(() => {
      if (target) {
        target.classList.add("opacity-50");
      }
    }, 0);
  }

  function handleDragEnd(e: DragEvent<HTMLButtonElement>) {
    e.currentTarget.classList.remove("opacity-50");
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

  // ─── Progress ────────────────────────────────────

  const currentScore = droppedItems.size;
  const progressPercent = TOTAL_CORRECT > 0 ? (currentScore / TOTAL_CORRECT) * 100 : 0;
  const targetLabel = config.target.label || "Zona Target";

  // ─── Cleanup touch clone on unmount ──────────────

  useEffect(() => {
    return () => {
      touchDragRef.current?.clone?.remove();
      window.clearTimeout(feedbackTimer.current);
      window.clearTimeout(completionTimer.current);
    };
  }, []);

  useEffect(() => {
    if (phase === "result") resultHeadingRef.current?.focus();
  }, [phase]);

  // ─── Result Phase ────────────────────────────────
 
  if (phase === "result") {
    return (
      <div className="w-full min-h-dvh bg-[#f7faf6] flex flex-col relative overflow-x-clip select-none">
        {/* Decorative Ambient Background Blobs */}
        <div className="absolute right-[-100px] top-[150px] w-[350px] h-[350px] rounded-full bg-primary/5 blur-3xl z-0 pointer-events-none" />
        <div className="absolute left-[-100px] bottom-[200px] w-[300px] h-[300px] rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none" />

        <main className="flex-1 flex flex-col items-center justify-center px-edge-margin py-5 gap-4 fade-in-up relative z-10">
          <div className="w-24 h-24 bg-gradient-to-br from-primary to-[#005c24] rounded-[2rem] flex items-center justify-center mb-2 shadow-[0_0_50px_rgba(0,101,44,0.3)] border border-primary-fixed/20 relative animate-bounce">
            {/* Glow ring */}
            <div className="absolute inset-[-4px] rounded-[2.2rem] border-2 border-primary/30 animate-pulse pointer-events-none"></div>
            <Trophy className="text-white w-12 h-12 stroke-[2]" />
          </div>
          
          <div className="text-center">
            <h2 ref={resultHeadingRef} tabIndex={-1} className="font-plus-jakarta-sans text-[32px] font-black text-primary uppercase tracking-tight">
              Kerja Bagus!
            </h2>
            <p className="font-inter text-sm text-on-surface-variant font-bold mt-1">
              Skor Anda: <span className="text-primary font-black">{currentScore}</span> / {TOTAL_CORRECT} Benar
            </p>
          </div>

          <div className="bg-white/80 backdrop-blur-md p-6 rounded-[2rem] w-full border border-outline-variant/15 flex gap-4 items-start shadow-xl shadow-primary/5">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 border border-primary/5 shadow-inner">
              <Info className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <h3 className="font-plus-jakarta-sans text-[14px] font-black text-on-surface mb-1 uppercase tracking-wider">Fakta Menarik</h3>
              <p className="font-inter text-xs text-on-surface-variant leading-relaxed font-semibold">
                Dana konservasi dan pengelolaan yang tepat sangat penting untuk menjaga kelestarian satwa
                langka di habitat aslinya.
              </p>
            </div>
          </div>

          {resultActions}
        </main>
      </div>
    );
  }
 
  // ─── Playing Phase ───────────────────────────────
 
  return (
    <div className="w-full min-h-dvh bg-[#f7faf6] flex flex-col relative overflow-x-clip select-none">
      {/* Decorative Ambient Background Blobs */}
      <div className="absolute right-[-100px] top-[150px] w-[350px] h-[350px] rounded-full bg-primary/5 blur-3xl z-0 pointer-events-none" />
      <div className="absolute left-[-100px] bottom-[200px] w-[300px] h-[300px] rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none" />

      {/* Header */}
      <header className="bg-gradient-to-br from-primary via-on-primary-fixed-variant to-[#002f12] text-on-primary flex items-center justify-between px-edge-margin pt-3 pb-4 rounded-b-3xl shadow-lg relative overflow-hidden shrink-0">
        {/* Glow Effects inside header */}
        <div aria-hidden="true" className="absolute w-72 h-72 rounded-full bg-[#95f8a7]/10 blur-3xl -right-20 -top-20 z-0 pointer-events-none" />
        <div aria-hidden="true" className="absolute w-60 h-60 rounded-full bg-primary/20 blur-3xl -left-20 -bottom-20 z-0 pointer-events-none" />

        <button
          onClick={onBack}
          aria-label="Kembali ke kandang"
          className="flex items-center justify-center size-11 shrink-0 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 active:scale-90 transition-transform cursor-pointer relative z-10"
        >
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <div className="flex items-center gap-2 relative z-10 bg-white/20 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
          <Beaker className="w-4 h-4 text-[#95f8a7]" />
          <span className="font-plus-jakarta-sans text-[11px] font-black tracking-wider uppercase text-white leading-none">Lab Interaktif</span>
        </div>
      </header>
 
      {/* Main Content Area */}
      <main className="flex-1 flex flex-col px-edge-margin py-stack-md gap-4 fade-in-up pb-6">
        {/* Progress Section */}
        <div className="flex flex-col gap-2 relative z-10 mt-2">
          <div className="flex justify-between items-center text-primary">
            <span className="font-plus-jakarta-sans text-[11px] font-extrabold uppercase tracking-widest text-[#00652c]/85">Progres Alokasi</span>
            <span className="font-plus-jakarta-sans text-sm font-black bg-primary/10 border border-primary/10 px-3 py-1 rounded-full text-primary leading-none">
              {currentScore} / {TOTAL_CORRECT} Benar
            </span>
          </div>
          <div className="h-2.5 bg-surface-container-high rounded-full overflow-hidden p-0.5 border border-outline-variant/5">
            <div
              className="h-full bg-primary transition-all duration-500 ease-out rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
 
        {/* Instruction Card */}
        <div className="bg-[#FFF8E1] border border-[#FFE082] p-4.5 rounded-2xl shadow-sm flex items-start gap-3 relative z-10">
          <Lightbulb className="w-5 h-5 text-[#FF8F00] shrink-0 mt-0.5" />
          <p className="font-inter text-xs text-[#5D4037] leading-relaxed font-semibold">
            Tarik item ke target, atau pilih item lalu aktifkan target.
          </p>
        </div>
 
        {/* Drop Zone */}
        <button
          type="button"
          ref={dropZoneRef}
          aria-label={`Tempatkan item di ${targetLabel}`}
          onClick={() => {
            if (selectedId !== null) handleProcessDrop(selectedId);
            else setAnnouncement("Pilih item terlebih dahulu.");
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "w-full cursor-pointer border-4 border-dashed border-outline-variant/30 rounded-3xl min-h-36 flex flex-col items-center justify-center gap-2 p-3 transition-colors duration-300 relative bg-white/70 backdrop-blur-md shadow-sm z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            (dropZoneActive || selectedId !== null) && "border-primary bg-primary/5 shadow-md",
            feedbackType === "correct" && "border-primary bg-primary/10 shadow-md",
            feedbackType === "wrong" && "border-red-500 bg-red-50/50 shake shadow-md"
          )}
        >
          {config.target.imageUrl ? (
            <MediaImage width={96} height={96}
              src={config.target.imageUrl}
              alt=""
              className="size-16 sm:size-24 object-contain rounded-2xl border border-outline-variant/10 bg-white/50 p-1"
            />
          ) : (
            <span aria-hidden="true" className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary border border-primary/5 mb-1 shadow-inner text-3xl">
              📥
            </span>
          )}
          <span className="font-plus-jakarta-sans text-lg font-black text-on-surface text-center px-4 leading-tight uppercase tracking-wide">
            {targetLabel}
          </span>
          {/* Feedback overlay */}
          <span
            aria-hidden="true"
            className={cn(
               "absolute inset-0 rounded-[2.5rem] flex items-center justify-center bg-white/95 backdrop-blur-xs transition-opacity duration-300 pointer-events-none",
               feedbackType ? "opacity-100" : "opacity-0"
            )}
          >
             {feedbackType === "correct" ? (
               <CheckCircle2 className="w-14 h-14 text-primary animate-pulse stroke-[2.5]" />
             ) : (
               <XCircle className="w-14 h-14 text-red-500 stroke-[2.5]" />
             )}
          </span>
        </button>

        <p role="status" aria-atomic="true" className="min-h-5 text-center font-inter text-sm font-semibold text-on-surface">
          {announcement}
        </p>
 
        {/* Draggable Items Grid */}
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 relative z-10 pb-4">
          {shuffledItems.map((item) => {
            const itemId = String(item.id);
            const isDropped = droppedItems.has(itemId);
            const isShaking = shakingItem === itemId;
 
            return (
              <button
                type="button"
                key={item.id}
                disabled={isDropped}
                aria-pressed={selectedId === itemId}
                draggable={!isDropped}
                onClick={event => handleSelect(event, itemId, item.label)}
                onDragStart={event => handleDragStart(event, itemId)}
                onDragEnd={handleDragEnd}
                onPointerDown={event => handlePointerDown(event, itemId)}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerEnd}
                onPointerCancel={handlePointerEnd}
                className={cn(
                  "bg-white/60 border border-outline-variant/15 rounded-2xl min-w-0 p-2.5 sm:p-4 flex flex-col items-center justify-center gap-2 shadow-xs hover:shadow-md transition-all select-none touch-none min-h-24 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary aria-pressed:border-primary aria-pressed:bg-primary/10",
                  !isDropped && "cursor-grab active:cursor-grabbing hover:border-primary/25",
                  isDropped && "drag-item-disabled bg-[#7cf994]/20 text-primary border-[#7cf994] opacity-50 scale-95 pointer-events-none",
                  isShaking && "border-red-500 bg-red-50/50 shake"
                )}
              >
                {item.imageUrl ? (
                  <MediaImage width={64} height={64}
                    src={item.imageUrl}
                    alt=""
                    className="size-12 sm:size-16 object-contain pointer-events-none rounded-xl"
                  />
                ) : (
                  <span aria-hidden="true" className="text-4xl pointer-events-none">📦</span>
                )}
                <span className="[overflow-wrap:anywhere] text-xs text-on-surface text-center pointer-events-none font-semibold leading-snug">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
