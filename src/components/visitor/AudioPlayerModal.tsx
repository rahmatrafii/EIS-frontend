"use client";

import { useRef, useState } from "react";
import { Pause, Play, RotateCcw, RotateCw } from "lucide-react";
import { MediaBottomSheet } from "./MediaBottomSheet";
import styles from "./media-sheet.module.css";
import { cn } from "@/lib/cn";

const heights = [18, 30, 24, 44, 36, 53, 28, 42, 53, 27, 45, 34, 49, 28, 36, 22, 16];

function timeLabel(seconds: number) {
  const time = Math.floor(seconds);
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, "0")}`;
}

interface AudioPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitName: string;
  audioUrl?: string;
}

export function AudioPlayerModal({ isOpen, onClose, exhibitName, audioUrl }: AudioPlayerModalProps) {
  return (
    <MediaBottomSheet isOpen={isOpen} onClose={onClose} title={`Suara ${exhibitName}`}>
      {audioUrl ? <AudioPlayer key={audioUrl} url={audioUrl} /> : <p className={styles.muted}>Rekaman audio belum tersedia.</p>}
    </MediaBottomSheet>
  );
}

function AudioPlayer({ url }: { url: string }) {
  const player = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);

  function seek(seconds: number) {
    if (!player.current || duration <= 0) return;
    const next = Math.max(0, Math.min(seconds, duration));
    player.current.currentTime = next;
    setElapsed(next);
  }

  function toggle() {
    const audio = player.current;
    if (!audio) return;
    if (audio.paused) void audio.play().catch(() => setFailed(true));
    else audio.pause();
  }

  return (
    <div className={styles.stack}>
      <audio
        ref={player} src={url} preload="metadata"
        onTimeUpdate={event => setElapsed(event.currentTarget.currentTime)}
        onLoadedMetadata={event => setDuration(Number.isFinite(event.currentTarget.duration) ? event.currentTarget.duration : 0)}
        onPlay={() => { setPlaying(true); setFailed(false); }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => { setFailed(true); setPlaying(false); }}
      />
      <div className={styles.sound} aria-hidden="true" data-playing={playing}>
        {heights.map((height, index) => <span key={index} style={{ height }} />)}
      </div>
      <div>
        <input
          type="range" className={styles.range} aria-label="Posisi audio" min={0} max={duration || 1} step={0.25}
          value={Math.min(elapsed, duration || 1)} disabled={!duration}
          onChange={event => seek(Number(event.currentTarget.value))}
        />
        <div className={styles.time}><span>{timeLabel(elapsed)}</span><span>{duration ? timeLabel(duration) : "—"}</span></div>
      </div>
      {failed && <p role="status" className={cn(styles.muted, styles.error)}>Audio belum bisa diputar.</p>}
      <div className={styles.controls}>
        <button type="button" className={styles.round} aria-label="Mundur 10 detik" disabled={!duration} onClick={() => seek(elapsed - 10)}>
          <RotateCcw aria-hidden="true" size={19} />
        </button>
        <button type="button" className={styles.play} aria-label={playing ? "Jeda audio" : "Putar audio"} onClick={toggle}>
          {playing ? <Pause aria-hidden="true" size={25} /> : <Play aria-hidden="true" size={25} />}
        </button>
        <button type="button" className={styles.round} aria-label="Maju 10 detik" disabled={!duration} onClick={() => seek(elapsed + 10)}>
          <RotateCw aria-hidden="true" size={19} />
        </button>
      </div>
    </div>
  );
}
