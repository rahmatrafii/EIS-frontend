"use client";

import { useRef, useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { MediaBottomSheet } from "./MediaBottomSheet";
import { cn } from "@/lib/cn";
import styles from "./media-sheet.module.css";

interface VideoPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitName: string;
  videoUrl?: string;
}

export function VideoPlayerModal({ isOpen, onClose, exhibitName, videoUrl }: VideoPlayerModalProps) {
  return (
    <MediaBottomSheet isOpen={isOpen} onClose={onClose} title={`Tonton Video ${exhibitName}`}>
      {videoUrl ? <VideoPlayer key={videoUrl} src={videoUrl} /> : <p className={styles.muted}>Video belum tersedia.</p>}
    </MediaBottomSheet>
  );
}

function VideoPlayer({ src }: { src: string }) {
  const player = useRef<HTMLVideoElement>(null);
  const [canSeek, setCanSeek] = useState(false);
  const [failed, setFailed] = useState(false);

  function seek(offset: number) {
    const video = player.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + offset));
  }

  return (
    <div className={styles.stack}>
      <video
        controls playsInline preload="metadata" src={src} ref={player} className={styles.video}
        onLoadedMetadata={event => setCanSeek(Number.isFinite(event.currentTarget.duration))}
        onError={() => { setFailed(true); setCanSeek(false); }}
      />
      {failed && <p role="status" className={cn(styles.muted, styles.error)}>Video belum bisa diputar.</p>}
      <div className={styles.controls}>
        <button type="button" className={styles.round} aria-label="Mundur 10 detik" disabled={!canSeek} onClick={() => seek(-10)}>
          <RotateCcw aria-hidden="true" size={19} />
        </button>
        <button type="button" className={styles.round} aria-label="Maju 10 detik" disabled={!canSeek} onClick={() => seek(10)}>
          <RotateCw aria-hidden="true" size={19} />
        </button>
      </div>
    </div>
  );
}
