"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { submitLabLog, getVisitorLabGames } from "@/services/track.service";
import { Beaker, Check, RotateCcw } from "lucide-react";
import { PageLoader } from "@/components/ui/PageLoader";
import { ROUTES } from "@/constants/routes";
import { DragDropGame } from "@/components/visitor/DragDropGame";
import { MatchingGame } from "@/components/visitor/MatchingGame";
import { PictureChoiceGame } from "@/components/visitor/PictureChoiceGame";
import { cn } from "@/lib/cn";
import type { LabLogPayload } from "@/types/tracking.types";
import type {
  AdminLabGame,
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

  const [exhibitName, setExhibitName] = useState("Satwa");
  const [interactionId, setInteractionId] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  
  const [games, setGames] = useState<AdminLabGame[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Load exhibit data from sessionStorage on mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const storedExhibit = sessionStorage.getItem("eis_current_exhibit");
      const storedIntId = sessionStorage.getItem("eis_current_interaction_id");

      if (storedExhibit) {
        try {
          const parsed = JSON.parse(storedExhibit) as { name?: string };
          if (parsed.name) {
            setExhibitName(parsed.name);
          }
        } catch {
          // Ignore parse errors
        }
      }

      if (storedIntId) {
        setInteractionId(parseInt(storedIntId, 10));
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  // Fetch games on mount
  useEffect(() => {
    if (!exhibitId) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      const result = await getVisitorLabGames(Number(exhibitId));
      if (!current) return;
      if (result.success) setGames(result.data);
      else setError(result.error.message || "Gagal memuat game");
      setLoading(false);
    }, 0);
    return () => {
      current = false;
      window.clearTimeout(timer);
    };
  }, [exhibitId]);

  // Find the selected game or use the first active game as fallback
  const selectedGame = gameId
    ? games.find((g) => g.id === Number(gameId))
    : games[0];

  // Handle back navigation
  function handleBack() {
    router.push(ROUTES.exhibit.detail(exhibitId));
  }

  if (loading) {
    return <PageLoader text="Memuat game..." minHeight="min-h-screen" />;
  }

  if (error || games.length === 0 || !selectedGame) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-screen bg-[#f7faf6] px-6 text-center relative select-none overflow-hidden">
        {/* Decorative Ambient Background Blobs */}
        <div className="absolute right-[-100px] top-[150px] w-[350px] h-[350px] rounded-full bg-primary/5 blur-3xl z-0 pointer-events-none" />
        <div className="absolute left-[-100px] bottom-[200px] w-[300px] h-[300px] rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none" />

        <div className="bg-gradient-to-b from-white/95 to-white/85 border border-white/50 shadow-xl shadow-primary/5 rounded-[2.5rem] p-8 backdrop-blur-lg flex flex-col items-center max-w-[340px] relative z-10">
          <div className="w-16 h-16 bg-primary/10 rounded-2xl flex items-center justify-center text-primary mb-6 border border-primary/5 shadow-inner">
            <Beaker className="w-8 h-8 text-primary" />
          </div>
          <h2 className="font-plus-jakarta-sans text-lg font-black text-on-surface mb-2 tracking-tight">
            {error || "Tidak Ada Game Aktif"}
          </h2>
          <p className="font-inter text-xs text-on-surface-variant leading-relaxed max-w-sm mb-6 font-medium">
            Belum ada permainan lab interaktif yang aktif untuk kandang ini.
          </p>
          <button
            onClick={handleBack}
            className="w-full bg-gradient-to-r from-primary to-[#005c24] text-white py-4 rounded-full font-plus-jakarta-sans text-xs font-black tracking-widest uppercase flex items-center justify-center shadow-lg shadow-primary/20 hover:brightness-105 active:scale-95 transition-all cursor-pointer"
          >
            Kembali ke Kandang
          </button>
        </div>
      </div>
    );
  }

  return (
    <LabGameRound
      key={`${exhibitId}:${selectedGame.id}:${round}`}
      selectedGame={selectedGame}
      exhibitName={exhibitName}
      interactionId={interactionId}
      onBack={handleBack}
      onReplay={() => setRound((current) => current + 1)}
    />
  );
}

type LabScoreSave =
  | { status: "saving" | "retrying" | "saved" | "failed"; payload: LabLogPayload }
  | { status: "unavailable" };

const saveMessages = {
  saving: "Menyimpan skor…",
  retrying: "Menyimpan skor…",
  saved: "Skor tersimpan.",
  failed: "Skor belum tersimpan.",
  unavailable: "Skor tidak dapat disimpan tanpa kunjungan kandang aktif.",
};

interface LabGameRoundProps {
  selectedGame: AdminLabGame;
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

    try {
      const result = await submitLabLog(payload);
      updateSave({ status: result.success ? "saved" : "failed", payload });
    } catch {
      updateSave({ status: "failed", payload });
    }
  }

  function handleGameComplete(score: number) {
    if (currentSave.current) return;

    if (interactionId === null || !Number.isInteger(interactionId) || interactionId < 1) {
      updateSave({ status: "unavailable" });
      return;
    }

    void saveScore({
      interactionId,
      gameName: selectedGame.title,
      actionTaken: "COMPLETED",
      scoreAchieved: score,
    });
  }

  function handleRetry() {
    if (currentSave.current?.status === "failed") {
      void saveScore(currentSave.current.payload);
    }
  }

  const saving = save?.status === "saving" || save?.status === "retrying";
  const failed = save?.status === "failed" || save?.status === "unavailable";
  const resultActions = (
    <div className="sticky bottom-0 z-20 grid w-full gap-2 border-t border-outline-variant/20 bg-white/95 px-edge-margin pt-3 pb-visitor-safe shadow-md backdrop-blur-lg">
      <p
        role="status"
        className={cn("text-center font-inter text-sm font-semibold", failed ? "text-red-700" : "text-on-surface-variant")}
      >
        {save ? saveMessages[save.status] : null}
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
          onClick={onReplay}
          disabled={saving}
          className="flex-1 min-h-11 min-w-0 px-2 py-2 rounded-full bg-white border border-outline-variant/35 text-primary font-plus-jakarta-sans text-[13px] font-black tracking-widest uppercase flex items-center justify-center gap-1.5 hover:bg-surface-container-low transition-all cursor-pointer active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
        >
          <RotateCcw aria-hidden="true" className="w-4 h-4 text-primary" />
          Main Lagi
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
