"use client";

import { useState } from "react";
import { Check, Link2 } from "lucide-react";
import type { MatchingConfig } from "@/types/admin.types";
import styles from "./lab.module.css";

type PairId = MatchingConfig["pairs"][number]["id"];
type Side = "left" | "right";
type Selection = { left: PairId | null; right: PairId | null };

const noSelection: Selection = { left: null, right: null };

export function MatchingGame({ config, onComplete }: {
  config: MatchingConfig;
  onComplete: (answers: string[]) => void;
}) {
  const [rightOrder] = useState(() => [...config.pairs].sort(() => Math.random() - 0.5));
  const [selected, setSelected] = useState<Selection>(noSelection);
  const [wrong, setWrong] = useState<Selection>(noSelection);
  const [matched, setMatched] = useState<PairId[]>([]);
  const [announcement, setAnnouncement] = useState("");

  function choose(side: Side, id: PairId) {
    const next = { ...selected, [side]: selected[side] === id ? null : id };
    setWrong(noSelection);
    if (next.left === null || next.right === null) {
      setSelected(next);
      setAnnouncement(next[side] === null ? "Pilihan dibatalkan." : "Sekarang pilih pasangannya.");
      return;
    }
    setSelected(noSelection);

    if (next.left !== next.right) {
      setWrong(next);
      setAnnouncement("Belum cocok. Coba pasangan lain.");
      return;
    }

    const pairs = [...matched, id];
    setMatched(pairs);
    setAnnouncement(`Cocok. ${pairs.length} dari ${config.pairs.length} pasangan ditemukan.`);
    if (pairs.length === config.pairs.length) onComplete(pairs.map(String));
  }

  const columns = [
    { side: "left", label: "Kolom kiri", key: "threat", pairs: config.pairs },
    { side: "right", label: "Kolom kanan", key: "solution", pairs: rightOrder },
  ] as const;

  return (
    <>
      <div className={styles.progress}>
        <span>{matched.length} / {config.pairs.length} pasangan</span>
        <progress aria-label="Pasangan ditemukan" max={config.pairs.length} value={matched.length} />
      </div>
      <h2>Temukan pasangannya</h2>
      <p className={styles.hint}>Pilih satu item dari tiap kolom.</p>
      <p role="status" className={styles.feedback} data-error={wrong.left !== null}>{announcement}</p>
      <div className={styles.matchGrid}>
        {columns.map(({ side, label, key, pairs }) => (
          <div className={styles.matchColumn} key={side} role="group" aria-label={label}>
            {pairs.map(pair => {
              const done = matched.includes(pair.id);
              const picked = selected[side] === pair.id;
              return (
                <button
                  key={pair.id}
                  type="button"
                  className={styles.matchChoice}
                  aria-pressed={picked}
                  disabled={done}
                  data-state={done ? "correct" : wrong[side] === pair.id ? "wrong" : undefined}
                  onClick={() => choose(side, pair.id)}
                >
                  <span>{pair[key]}</span>
                  {done ? <Check aria-hidden="true" size={16} /> : picked ? <Link2 aria-hidden="true" size={16} /> : null}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </>
  );
}
