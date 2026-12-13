"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Gamepad2, Loader2, PawPrint, RotateCcw, Trophy } from "lucide-react";

import { APP_NAME } from "@/constants/env";
import { ROUTES } from "@/constants/routes";
import { PageTransition } from "@/components/layout/PageTransition";
import { MediaImage } from "@/components/ui/MediaImage";
import { DragDropGame } from "@/components/visitor/DragDropGame";
import { MatchingGame } from "@/components/visitor/MatchingGame";
import { PictureChoiceGame } from "@/components/visitor/PictureChoiceGame";
import { useVisitorLabGames } from "@/hooks/useVisitorLabGames";
import { submitLabLog } from "@/services/track.service";
import { cn } from "@/lib/cn";

import type { LabLogPayload, VisitorLabGame } from "@/types/tracking.types";
import type { DragDropConfig, MatchingConfig, PictureChoiceConfig } from "@/types/admin.types";

import styles from "@/components/visitor/lab.module.css";
import visit from "@/components/visitor/visit.module.css";

function LabFrame({ children, onBack, saving }: {
  children: ReactNode;
  onBack: () => void;
  saving?: boolean;
}) {
  return (
    <PageTransition className={cn(visit.page, styles.page)}>
      <header className={cn(visit.topbar, styles.wrap)}>
        <button type="button" onClick={onBack} disabled={saving} className={visit.iconButton} aria-label="Kembali ke kandang">
          <ArrowLeft aria-hidden="true" size={20} />
        </button>
        <span className={cn(visit.brand, styles.brand)}>
          <Image src="/images/logo.svg" alt="" width={28} height={28} />
          {APP_NAME}
        </span>
      </header>
      <main className={styles.wrap}>{children}</main>
    </PageTransition>
  );
}

export function LabGameContent({ exhibitId }: { exhibitId: string }) {
  const router = useRouter();
  const gameId = useSearchParams().get("gameId");
  const [checkIn, setCheckIn] = useState<{
    exhibitId: string; name: string; interactionId: number; imageUrl?: string;
  } | null>(null);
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
          const parsed = JSON.parse(storedExhibit) as { id?: number; name?: string; imageUrl?: string };
          if (String(parsed.id) === exhibitId) {
            setCheckIn({ exhibitId, name: parsed.name || "Satwa", interactionId, imageUrl: parsed.imageUrl });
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

  if (!selectedGame) {
    const title = !result ? "Memuat permainan…"
      : !result.success ? "Permainan belum bisa dimuat"
      : gameId === null ? "Belum ada permainan aktif" : "Permainan ini sudah tidak tersedia";

    return (
      <LabFrame onBack={handleBack}>
        <section className={cn(styles.empty, styles.enter)}>
          <span className={styles.medal}>
            {result ? <Gamepad2 aria-hidden="true" /> : <Loader2 className="motion-safe:animate-spin" aria-hidden="true" />}
          </span>
          <div role={!result ? "status" : !result.success ? "alert" : undefined}>
            <h1>{title}</h1>
          </div>
          {result && (
            <div className={styles.actions}>
              {!result.success && <button type="button" onClick={retry} className={visit.primary}>Coba lagi</button>}
              <button type="button" onClick={handleBack} className={result.success ? visit.primary : visit.secondary}>
                Kembali ke kandang
              </button>
            </div>
          )}
        </section>
      </LabFrame>
    );
  }

  return (
    <LabGameRound
      key={`${exhibitId}:${selectedGame.id}:${selectedGame.version}:${round}`}
      game={selectedGame}
      checkIn={activeCheckIn}
      focusOnStart={round > 0}
      onBack={handleBack}
      onReplay={() => setRound(current => current + 1)}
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

function LabGameRound({ game, checkIn, focusOnStart, onBack, onReplay }: {
  game: VisitorLabGame;
  checkIn: { name: string; imageUrl?: string; interactionId: number } | null;
  focusOnStart: boolean;
  onBack: () => void;
  onReplay: () => void;
}) {
  const interactionId = checkIn?.interactionId ?? null;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const outcomeRef = useRef<HTMLHeadingElement>(null);
  const [imageFailed, setImageFailed] = useState(false);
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
      gameId: game.id,
      gameVersion: game.version,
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
  const completed = save !== null;
  const reload = save?.status === "unavailable" && save.reload;

  useEffect(() => {
    if (completed) outcomeRef.current?.focus();
    else if (focusOnStart) titleRef.current?.focus();
  }, [completed, focusOnStart]);

  const matching = game.gameType === "MATCHING" ? game.gameConfig as MatchingConfig : null;
  const picture = game.gameType === "PICTURE_CHOICE" ? game.gameConfig as PictureChoiceConfig : null;
  const drag = game.gameType === "DRAG_DROP" ? game.gameConfig as DragDropConfig : null;
  const itemCount = drag?.items.filter(item => item.isCorrect).length ?? 0;
  const outcome = matching ? `${matching.pairs.length} dari ${matching.pairs.length} pasangan cocok`
    : picture ? "Jawabanmu tepat" : `${itemCount} dari ${itemCount} item tepat`;
  const repeatedExhibitName = checkIn ? ` ? ${checkIn.name}` : "";
  const title = repeatedExhibitName && game.title.endsWith(repeatedExhibitName)
    ? game.title.slice(0, -repeatedExhibitName.length)
    : game.title;

  return (
    <LabFrame onBack={onBack} saving={saving}>
      <section className={styles.hero} aria-labelledby="lab-title">
        <div className={styles.heroCopy}>
          <p className={styles.labLabel}><Gamepad2 aria-hidden="true" size={17} /> Lab Interaktif</p>
          <h1 id="lab-title" ref={titleRef} tabIndex={-1}>{title}</h1>
          {checkIn?.name && <p className={styles.exhibit}><PawPrint aria-hidden="true" size={15} /> {checkIn.name}</p>}
        </div>
        <div className={styles.heroArt} aria-hidden="true">
          {checkIn?.imageUrl && !imageFailed
            ? <MediaImage src={checkIn.imageUrl} alt="" fill sizes="(min-width: 720px) 220px, 30vw" onError={() => setImageFailed(true)} />
            : <Gamepad2 />}
        </div>
      </section>

      {completed ? (
        <section className={cn(styles.result, styles.enter)} aria-labelledby="lab-result">
          <span className={styles.medal}><Trophy aria-hidden="true" /></span>
          <h2 id="lab-result" ref={outcomeRef} tabIndex={-1}>Permainan selesai</h2>
          <p className={styles.outcome}>{outcome}</p>
          <p role="status" className={styles.saveStatus} data-error={save.status === "failed" || save.status === "unavailable"}>
            {saving && <Loader2 className="motion-safe:animate-spin" aria-hidden="true" size={16} />}
            {"message" in save ? save.message : saveMessages[save.status]}
          </p>

          {matching && (
            <ul className={styles.review} aria-label="Pasangan yang benar">
              {matching.pairs.map(pair => (
                <li key={pair.id}><span>{pair.threat}</span><ArrowRight aria-hidden="true" size={16} /><span>{pair.solution}</span></li>
              ))}
            </ul>
          )}

          <div className={styles.actions}>
            {(save.status === "failed" || save.status === "retrying") && (
              <button type="button" className={visit.primary} disabled={saving} onClick={handleRetry}>Coba simpan lagi</button>
            )}
            <div className={styles.resultNavigation}>
              <button type="button" className={visit.secondary} disabled={saving} onClick={reload ? () => window.location.reload() : onReplay}>
                <RotateCcw aria-hidden="true" size={16} /> {reload ? "Muat ulang" : "Main lagi"}
              </button>
              <button type="button" className={save.status === "failed" ? visit.secondary : visit.primary} disabled={saving} onClick={onBack}>
                Ke kandang <ArrowRight aria-hidden="true" size={16} />
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className={cn(styles.board, styles.enter)} aria-label="Arena permainan">
          {matching && <MatchingGame config={matching} onComplete={handleGameComplete} />}
          {picture && <PictureChoiceGame config={picture} onComplete={handleGameComplete} />}
          {drag && <DragDropGame config={drag} onComplete={handleGameComplete} />}
        </section>
      )}
    </LabFrame>
  );
}
