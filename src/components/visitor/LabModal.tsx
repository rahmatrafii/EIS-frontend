"use client";

import { useRouter, useParams } from "next/navigation";
import { X, ChevronRight, Gamepad2, Layers, HelpCircle } from "lucide-react";
import { ROUTES } from "@/constants/routes";
import { useVisitorLabGames } from "@/hooks/useVisitorLabGames";
import { Button } from "@/components/ui/Button";
import { MediaBottomSheet } from "./MediaBottomSheet";

interface LabModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitName: string;
}

const gamePresentation = {
  DRAG_DROP: {
    label: "Drag & Drop",
    icon: Gamepad2,
    color: "bg-secondary-container text-on-secondary-container border-secondary/20",
  },
  MATCHING: {
    label: "Pasangkan",
    icon: Layers,
    color: "bg-surface-variant text-on-surface-variant border-outline-variant/10",
  },
  PICTURE_CHOICE: {
    label: "Pilihan Bergambar",
    icon: HelpCircle,
    color: "bg-primary-container text-on-primary-container border-primary/20",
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
        <Button type="button" size="lg" onClick={retry} className="rounded-full">Coba Lagi</Button>
      </div>
    );
  }

  if (result.data.length === 0) {
    return <p className="py-8 text-center text-on-surface-variant">Belum ada game interaktif untuk kandang ini.</p>;
  }

  return (
    <div className="space-y-4 pt-6">
      <p className="text-on-surface-variant">Pilih permainan untuk memulai.</p>
      {result.data.map(game => {
        const { label, icon: Icon, color } = gamePresentation[game.gameType];
        return (
          <button
            key={game.id}
            type="button"
            onClick={() => onSelect(game.id)}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-2xl border border-outline-variant/15 bg-white/70 p-3 text-left transition-colors hover:border-primary/25 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-4"
          >
            <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl border shadow-inner sm:size-14 ${color}`}>
              <Icon aria-hidden="true" className="size-6" />
            </div>
            <div className="min-w-0 flex-1">
              <span className="block font-plus-jakarta-sans text-sm font-bold text-on-surface [overflow-wrap:anywhere]">{game.title}</span>
              <span className="mt-0.5 block font-inter text-[11px] font-semibold text-on-surface-variant">{label}</span>
            </div>
            <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-outline transition-colors group-hover:text-primary" />
          </button>
        );
      })}
    </div>
  );
}

export function LabModal({ isOpen, onClose, exhibitName }: LabModalProps) {
  const router = useRouter();
  const { exhibit_id: exhibitId } = useParams<{ exhibit_id: string }>();

  const customHeader = (
    <header className="px-edge-margin pb-3 shrink-0 flex items-start justify-between gap-3 border-b border-outline-variant/10 select-none">
      <div>
        <h1 className="font-plus-jakarta-sans text-lg font-black text-on-surface uppercase tracking-wider">Interactive Lab</h1>
        <p className="font-inter text-xs text-on-surface-variant font-medium mt-0.5 [overflow-wrap:anywhere]">{exhibitName}</p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        className="size-11 shrink-0 rounded-full bg-surface-container flex items-center justify-center text-on-surface hover:bg-surface-variant transition-colors cursor-pointer"
      >
        <X aria-hidden="true" className="size-5" />
      </button>
    </header>
  );

  return (
    <MediaBottomSheet isOpen={isOpen} onClose={onClose} title={`Interactive Lab ${exhibitName}`} customHeader={customHeader}>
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
