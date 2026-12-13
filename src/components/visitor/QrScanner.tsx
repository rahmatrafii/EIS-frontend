// src/components/visitor/QrScanner.tsx
"use client";

import type { Ref } from "react";
import { cn } from "@/lib/cn";
import styles from "./visit.module.css";

interface QrScannerProps {
  videoRef: Ref<HTMLVideoElement>;
  isScanning: boolean;
  className?: string;
}

export function QrScanner({ videoRef, isScanning, className }: QrScannerProps) {
  return (
    <div className={cn(styles.scanner, className)}>
      <video
        ref={videoRef}
        aria-label="Pratinjau kamera"
        className="absolute inset-0 h-full w-full object-cover"
        muted
        playsInline
        autoPlay
      />

      <div className={styles.reticle} aria-hidden="true">
        <span className="absolute -top-px -left-px size-8 rounded-tl-[1.25rem] border-t-4 border-l-4" />
        <span className="absolute -top-px -right-px size-8 rounded-tr-[1.25rem] border-t-4 border-r-4" />
        <span className="absolute -bottom-px -left-px size-8 rounded-bl-[1.25rem] border-b-4 border-l-4" />
        <span className="absolute -bottom-px -right-px size-8 rounded-br-[1.25rem] border-b-4 border-r-4" />
        {isScanning && <span className={styles.scanLine} />}
      </div>
    </div>
  );
}
