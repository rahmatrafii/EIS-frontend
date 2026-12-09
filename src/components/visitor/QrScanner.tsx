// src/components/visitor/QrScanner.tsx
"use client";

import { RefObject } from "react";
import { cn } from "@/lib/cn";

interface QrScannerProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  isScanning: boolean;
  className?: string;
}

export function QrScanner({ videoRef, isScanning, className }: QrScannerProps) {
  return (
    <div className={cn("relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-black [container-type:size]", className)}>
      {/* Video stream */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover z-0"
        muted
        playsInline
        autoPlay
      />

      {/* QR Target Reticle Container */}
      <div className="relative z-20 aspect-square w-[min(16.25rem,85cqw,85cqh)] rounded-2xl shadow-[0_0_0_100vmax_rgba(0,0,0,0.6)]">
        {/* Reticle corners */}
        <div
          className="absolute size-8 sm:size-10 border-primary-fixed border-t-4 border-l-4 rounded-tl-2xl"
          style={{ top: 0, left: 0 }}
        />
        <div
          className="absolute size-8 sm:size-10 border-primary-fixed border-t-4 border-r-4 rounded-tr-2xl"
          style={{ top: 0, right: 0 }}
        />
        <div
          className="absolute size-8 sm:size-10 border-primary-fixed border-b-4 border-l-4 rounded-bl-2xl"
          style={{ bottom: 0, left: 0 }}
        />
        <div
          className="absolute size-8 sm:size-10 border-primary-fixed border-b-4 border-r-4 rounded-br-2xl"
          style={{ bottom: 0, right: 0 }}
        />

        {/* Scan Laser Line */}
        {isScanning && (
          <div className="pointer-events-none absolute inset-0 z-30 motion-safe:animate-scanline" aria-hidden="true">
            <div className="h-0.5 w-full bg-primary-fixed shadow-[0_0_12px_3px_rgba(0,101,44,0.7)]" />
          </div>
        )}
      </div>

    </div>
  );
}
