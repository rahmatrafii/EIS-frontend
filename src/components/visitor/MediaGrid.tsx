"use client";

import { Gamepad2, Headphones, Image as ImageIcon, Play } from "lucide-react";
import { recordInteraction } from "@/services/track.service";

import type { MediaType } from "@/types/exhibit.types";

import styles from "./media-grid.module.css";

const mediaOptions = [
  { type: "audio", trackingType: "AUDIO", label: "Audio", icon: Headphones },
  { type: "video", trackingType: "VIDEO", label: "Video", icon: Play },
  { type: "infographic", trackingType: "IMAGE_INFOGRAPHIC", label: "Infografis", icon: ImageIcon },
  { type: "lab", trackingType: "INTERACTIVE_LAB", label: "Lab interaktif", icon: Gamepad2 },
] as const;

interface MediaGridProps {
  interactionId: number | null;
  mediaUrls: Record<Exclude<MediaType, "lab">, string | undefined>;
  onMediaClick: (type: MediaType) => void;
}

export function MediaGrid({ interactionId, mediaUrls, onMediaClick }: MediaGridProps) {
  function handleMediaClick({ type, trackingType }: (typeof mediaOptions)[number]) {
    onMediaClick(type);
    if (!interactionId) return;

    void recordInteraction({ interactionId, mediaType: trackingType })
      .then((result) => {
        if (!result.success) console.warn("Gagal mencatat interaksi:", result.error.message);
      })
      .catch((error) => console.warn("Gagal mencatat interaksi:", error));
  }

  return (
    <div className={styles.grid}>
      {mediaOptions.map((option) => {
        const { type, label, icon: Icon } = option;
        const unavailable = type !== "lab" && !mediaUrls[type];

        return (
          <button
            key={type}
            type="button"
            className={styles.option}
            data-media={type}
            disabled={unavailable}
            aria-haspopup={unavailable ? undefined : "dialog"}
            onClick={() => handleMediaClick(option)}
          >
            <span className={styles.icon}>
              <Icon aria-hidden="true" />
            </span>
            <span className={styles.label}>{label}</span>
            {unavailable && <span className={styles.unavailable}>Belum tersedia</span>}
          </button>
        );
      })}
    </div>
  );
}
