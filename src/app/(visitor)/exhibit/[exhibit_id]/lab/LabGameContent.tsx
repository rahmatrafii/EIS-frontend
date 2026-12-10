"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { submitLabLog } from "@/services/track.service";
import { useVisitorLabGames } from "@/hooks/useVisitorLabGames";
import { Beaker, Check, RotateCcw } from "lucide-react";
import { PageLoader } from "@/components/ui/PageLoader";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { DragDropGame } from "@/components/visitor/DragDropGame";
import { MatchingGame } from "@/components/visitor/MatchingGame";
import { PictureChoiceGame } from "@/components/visitor/PictureChoiceGame";
import { cn } from "@/lib/cn";
import type { LabLogPayload, VisitorLabGame } from "@/types/tracking.types";
import type {
  DragDropConfig,
  MatchingConfig,
  PictureChoiceConfig,
} from "@/types/admin.types";

interface LabGameContentProps {
  exhibitId: string;
}

export function LabGameContent({ exhibitId }: LabGameContentProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const gameId = searchParams.get("gameId");

  const [checkIn, setCheckIn] = useState<{ exhibitId: string; name: string; interactionId: number } | null>(null);
  const [round, setRound] = useState(0);
  const { result, retry } = useVisitorLabGames(Number(exhibitId));

  // Load exhibit data from sessionStorage on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedExhibit = sessionStorage.getItem("eis_current_exhibit");
      const interactionId = Number(sessionStorage.getItem("eis_current_interaction_id"));
      setCheckIn(null);

      if (storedExhibit && Number.isSafeInteger(interactionId) && interactionId > 0) {
        try {
          const parsed = JSON.parse(storedExhibit) as { id?: number; name?: string };
          if (String(parsed.id) === exhibitId) {
            setCheckIn({ exhibitId, name: parsed.name || "Satwa", interactionId });
          }
        } catch {
          // This tab does not have a usable check-in for the current exhibit.
        }
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [exhibitId]);

  const selectedGame = result?.success ? result.data.find(game =>
    game.exhibitId === Number(exhibitId) && (gameId === null || game.id === Number(gameId))
  ) : undefined;
  const activeCheckIn = checkIn?.exhibitId === exhibitId ? checkIn : null;

  // Handle back navigation
  function handleBack() {
    router.push(ROUTES.exhibit.detail(exhibitId));
  }

  if (!result) {
    return <div role="status"><PageLoader text="Memuat game..." minHeight="min-h-screen" /></div>;
  }

  if (!selectedGame) {
    const title = !result.success
      ? "Game belum bisa dimuat"
      : gameId === null ? "Belum ada permainan aktif" : "Permainan ini sudah tidak tersedia";
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-[#f7faf6] px-6 text-center relative select-none overflow-hidden">
        {/* Decorative Ambient Background Blobs */}
        <div className="absolute right-[-100px] top-[150px] w-[350px] h-[350px] rounded-full bg-primary/5 blur-3xl z-0 pointer-events-none" />
        <div className="absolute left-[-100px] bottom-[200px] w-[300px] h-[300px] rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none" />

        <div className="bg-gradient-to-b from-white/95 to-white/85 border border-white/50 shadow-xl shadow-primary/5 rounded-[2.5rem] p-8 backdrop-blur-lg flex flex-col items-center max-w-[340px] relative z-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 border border-primary/5 shadow-inner">
            <Beaker aria-hidden="true" className="w-8 h-8 text-primary" />
          </div>
          <div role={result.success ? undefined : "alert"}>
            <h2 className="font-plus-jakarta-sans text-lg font-black text-on-surface mb-2 tracking-tight">{title}</h2>
          </div>
          {result.success && gameId !== null && (
            <p className="font-inter text-sm text-on-surface-variant leading-relaxed mb-4">
              Kembali ke kandang untuk membuka daftar permainan.
            </p>
          )}
          <div className="mt-3 grid w-full gap-2">
            {!result.success && (
              <Button type="button" size="lg" onClick={retry} className="rounded-full">Coba Lagi</Button>
            )}
            <Button type="button" size="lg" variant={result.success ? "primary" : "secondary"} onClick={handleBack} className="rounded-full">
              Kembali ke Kandang
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <LabGameRound
      key={`${exhibitId}:${selectedGame.id}:${selectedGame.version}:${round}`}
      selectedGame={selectedGame}
      exhibitName={activeCheckIn?.name ?? "Satwa"}
      interactionId={activeCheckIn?.interactionId ?? null}
      onBack={handleBack}
      onReplay={() => setRound((current) => current + 1)}
    />
  );
}

type LabScoreSave =
  | { status: "saving" | "retrying" | "saved"; payload: LabLogPayload }
  | { status: "failed"; payload: LabLogPayload; message: string }
  | { status: "unavailable"; message: string; reload?: boolean };

const saveMessages = {
  saving: "Menyimpan skor…",
  retrying: "Menyimpan skor…",
  saved: "Skor tersimpan.",
};

function makeRoundId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const id = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${id.slice(0, 8)}-${id.slice(8, 12)}-${id.slice(12, 16)}-${id.slice(16, 20)}-${id.slice(20)}`;
}

interface LabGameRoundProps {
  selectedGame: VisitorLabGame;
  exhibitName: string;
  interactionId: number | null;
  onBack: () => void;
  onReplay: () => void;
}

function LabGameRound({ selectedGame, exhibitName, interactionId, onBack, onReplay }: LabGameRoundProps) {
  const [save, setSave] = useState<LabScoreSave | null>(null);
  const currentSave = useRef<LabScoreSave | null>(null);

  function updateSave(next: LabScoreSave) {
    currentSave.current = next;
    setSave(next);
  }

  async function saveScore(payload: LabLogPayload) {
    updateSave({ status: currentSave.current?.status === "failed" ? "retrying" : "saving", payload });

    const result = await submitLabLog(payload);
    if (result.success) {
      updateSave({ status: "saved", payload });
      return;
    }

    const { code, message, statusCode } = result.error;
    if (statusCode >= 400 && statusCode < 500) {
      updateSave({ status: "unavailable", message, reload: code === "LAB_GAME_CHANGED" });
    } else {
      updateSave({
        status: "failed",
        payload,
        message: statusCode === 0 ? "Status penyimpanan belum diketahui." : "Skor belum dapat disimpan.",
      });
    }
  }

  function handleGameComplete(answers: string[]) {
    if (currentSave.current) return;

    if (interactionId === null || !Number.isInteger(interactionId) || interactionId < 1) {
      updateSave({ status: "unavailable", message: "Pindai QR kandang ini agar hasil permainan bisa disimpan." });
      return;
    }

    void saveScore({
      interactionId,
      gameId: selectedGame.id,
      gameVersion: selectedGame.version,
      roundId: makeRoundId(),
      answers,
    });
  }

  function handleRetry() {
    if (currentSave.current?.status === "failed") {
      void saveScore(currentSave.current.payload);
    }
  }

  const saving = save?.status === "saving" || save?.status === "retrying";
  const failed = save?.status === "failed" || save?.status === "unavailable";
  const reload = save?.status === "unavailable" && save.reload;
  const resultActions = (
    <div className="sticky bottom-0 z-20 grid w-full gap-2 border-t border-outline-variant/20 bg-white/95 px-edge-margin pt-3 pb-visitor-safe shadow-md backdrop-blur-lg">
      <p
        role="status"
        className={cn("text-center font-inter text-sm font-semibold", failed ? "text-red-700" : "text-on-surface-variant")}
      >
        {save ? ("message" in save ? save.message : saveMessages[save.status]) : null}
      </p>
      {save?.status === "failed" || save?.status === "retrying" ? (
        <button
          type="button"
          onClick={handleRetry}
          aria-disabled={saving}
          className="min-h-11 w-full cursor-pointer rounded-full bg-primary px-3 py-2 font-plus-jakarta-sans text-sm font-bold text-white hover:brightness-105 aria-disabled:cursor-wait aria-disabled:opacity-60"
        >
          Coba Simpan Lagi
        </button>
      ) : null}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={reload ? () => window.location.reload() : onReplay}
          disabled={saving}
          className="flex-1 min-h-11 min-w-0 px-2 py-2 rounded-full bg-white border border-outline-variant/35 text-primary font-plus-jakarta-sans text-[13px] font-black tracking-widest uppercase flex items-center justify-center gap-1.5 hover:bg-surface-container-low transition-all cursor-pointer active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
        >
          <RotateCcw aria-hidden="true" className="w-4 h-4 text-primary" />
          {reload ? "Muat Ulang Game" : "Main Lagi"}
        </button>
        <button
          type="button"
          onClick={onBack}
          disabled={saving}
          className="flex-1 min-h-11 min-w-0 px-2 py-2 rounded-full bg-gradient-to-r from-primary to-[#005c24] text-white font-plus-jakarta-sans text-[13px] font-black tracking-widest uppercase flex items-center justify-center gap-1.5 hover:brightness-105 transition-all shadow-lg shadow-primary/25 cursor-pointer active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
        >
          <Check aria-hidden="true" className="w-4 h-4 text-white stroke-[3]" />
          Ke Kandang
        </button>
      </div>
    </div>
  );

  const gameProps = { onComplete: handleGameComplete, onBack, resultActions };
  if (selectedGame.gameType === "MATCHING") {
    return <MatchingGame config={selectedGame.gameConfig as MatchingConfig} {...gameProps} />;
  }

  if (selectedGame.gameType === "PICTURE_CHOICE") {
    return <PictureChoiceGame config={selectedGame.gameConfig as PictureChoiceConfig} {...gameProps} />;
  }

  // Fallback to DRAG_DROP
  return (
    <DragDropGame
      exhibitName={exhibitName}
      config={selectedGame.gameConfig as DragDropConfig}
      {...gameProps}
    />
  );
}
