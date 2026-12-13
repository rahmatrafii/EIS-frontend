"use client";

import { useId, useState } from "react";
import { Image as ImageIcon, X } from "lucide-react";
import { MediaImage } from "@/components/ui/MediaImage";
import type { PictureChoiceConfig } from "@/types/admin.types";
import styles from "./lab.module.css";

export function PictureChoiceGame({ config, onComplete }: {
  config: PictureChoiceConfig;
  onComplete: (answers: string[]) => void;
}) {
  const questionId = useId();
  const [wrongOptions, setWrongOptions] = useState<Set<string | number>>(new Set());
  const [announcement, setAnnouncement] = useState("");

  function choose(option: PictureChoiceConfig["options"][number]) {
    if (option.isCorrect) {
      onComplete([String(option.id)]);
      return;
    }
    setWrongOptions(previous => new Set(previous).add(option.id));
    setAnnouncement(`${option.label} belum tepat. Coba gambar lain.`);
  }

  return (
    <>
      <h2 id={questionId}>{config.question}</h2>
      <p className={styles.hint}>Pilih satu gambar untuk menjawab.</p>
      <p role="status" className={styles.feedback} data-error={!!announcement}>{announcement}</p>
      <div className={styles.pictureGrid} role="group" aria-labelledby={questionId}>
        {config.options.map(option => {
          const wrong = wrongOptions.has(option.id);
          return (
            <button
              key={option.id}
              type="button"
              disabled={wrong}
              className={styles.choice}
              data-state={wrong ? "wrong" : undefined}
              onClick={() => choose(option)}
            >
              <span className={styles.optionPhoto}>
                {option.imageUrl
                  ? <MediaImage fill sizes="(min-width: 720px) 250px, 45vw" src={option.imageUrl} alt="" />
                  : <ImageIcon aria-hidden="true" size={27} />}
                {wrong && <span className={styles.wrongIcon}><X aria-hidden="true" size={15} /></span>}
              </span>
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}
