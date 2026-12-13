// src/components/visitor/SessionTimer.tsx
"use client";

import { useEffect, useState } from "react";
import styles from "./visit.module.css";

interface SessionTimerProps {
  checkInAt?: string;
  checkInLabel?: string;
  isCompleted?: boolean;
}

export function SessionTimer({ checkInAt, checkInLabel, isCompleted = false }: SessionTimerProps) {
  // Calculate initial elapsed time directly in state to avoid flash of "00:00" and fix synchronous setState lints
  const [elapsed, setElapsed] = useState<string>(() => {
    if (!checkInAt) return "00:00";
    const checkInTime = new Date(checkInAt).getTime();
    if (isNaN(checkInTime)) return "00:00";

    const diffMs = Date.now() - checkInTime;
    if (diffMs <= 0) return "00:00";

    const totalSec = Math.floor(diffMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    const formattedMins = mins.toString().padStart(2, "0");
    const formattedSecs = secs.toString().padStart(2, "0");

    if (hrs > 0) {
      const formattedHrs = hrs.toString().padStart(2, "0");
      return `${formattedHrs}:${formattedMins}:${formattedSecs}`;
    }
    return `${formattedMins}:${formattedSecs}`;
  });

  useEffect(() => {
    if (!checkInAt || isCompleted) return;

    const checkInTime = new Date(checkInAt).getTime();
    if (isNaN(checkInTime)) return;

    const interval = setInterval(() => {
      const now = Date.now();
      const diffMs = now - checkInTime;

      if (diffMs <= 0) {
        setElapsed("00:00");
        return;
      }

      const totalSec = Math.floor(diffMs / 1000);
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      const formattedMins = mins.toString().padStart(2, "0");
      const formattedSecs = secs.toString().padStart(2, "0");

      if (hrs > 0) {
        const formattedHrs = hrs.toString().padStart(2, "0");
        setElapsed(`${formattedHrs}:${formattedMins}:${formattedSecs}`);
      } else {
        setElapsed(`${formattedMins}:${formattedSecs}`);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [checkInAt, isCompleted]);

  return (
    <div className={styles.session}>
      <span className={styles.sessionBadge}>
        {isCompleted ? "Kunjungan selesai" : `Sesi aktif · ${elapsed}`}
      </span>
      {checkInLabel && <span>Check-in: {checkInLabel}</span>}
    </div>
  );
}
