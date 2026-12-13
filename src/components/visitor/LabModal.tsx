"use client";

import { useRouter, useParams } from "next/navigation";
import { ArrowRight, Gamepad2, Layers, Image as ImageIcon } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useVisitorLabGames } from "@/hooks/useVisitorLabGames";
import { MediaBottomSheet } from "./MediaBottomSheet";
import styles from "./media-sheet.module.css";

interface LabModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitName: string;
}

const gamePresentation = {
  DRAG_DROP: {
    label: "Geser dan tempatkan",
    icon: Gamepad2,
  },
  MATCHING: {
    label: "Pasangkan",
    icon: Layers,
  },
  PICTURE_CHOICE: {
    label: "Kuis bergambar",
    icon: ImageIcon,
  },
};

function LabGameList({ exhibitId, onSelect }: { exhibitId: number; onSelect: (gameId: number) => void }) {
  const { result, retry } = useVisitorLabGames(exhibitId);
  if (!result) {
    return (
      <div role="status" className="py-12 flex flex-col items-center justify-center gap-3">
        <div aria-hidden="true" className="size-8 border-3 border-primary border-t-transparent rounded-full motion-safe:animate-spin" />
        <p className="text-sm font-medium text-on-surface-variant">Memuat daftar game...</p>
      </div>
    );
  }

  if (!result.success) {
    return (
      <div className="grid justify-items-center gap-3 py-8 text-center">
        <p role="alert" className="text-on-surface-variant">Daftar game belum bisa dimuat.</p>
        <button type="button" onClick={retry} className={styles.action}>Coba lagi</button>
      </div>
    );
  }

  if (result.data.length === 0) {
    return <p className="py-8 text-center text-on-surface-variant">Belum ada game interaktif untuk kandang ini.</p>;
  }

  return (
    <div className={styles.stack}>
      {result.data.map(game => {
        const { label, icon: Icon } = gamePresentation[game.gameType];
        return (
          <button
            key={game.id}
            type="button"
            onClick={() => onSelect(game.id)}
            className={styles.selectGame}
          >
            <span className={styles.gameIcon}>
              <Icon aria-hidden="true" className="size-6" />
            </span>
            <span className={styles.gameLabel}>
              <strong>{game.title}</strong>
              <small>{label}</small>
            </span>
            <ArrowRight aria-hidden="true" size={18} className="shrink-0" />
          </button>
        );
      })}
    </div>
  );
}

export function LabModal({ isOpen, onClose, exhibitName }: LabModalProps) {
  const router = useRouter();
  const { exhibit_id: exhibitId } = useParams<{ exhibit_id: string }>();

  return (
    <MediaBottomSheet isOpen={isOpen} onClose={onClose} title="Lab interaktif" subtitle={exhibitName}>
      <LabGameList
        exhibitId={Number(exhibitId)}
        onSelect={gameId => {
          onClose();
          router.push(`${ROUTES.exhibit.lab(exhibitId)}?gameId=${gameId}`);
        }}
      />
    </MediaBottomSheet>
  );
}
