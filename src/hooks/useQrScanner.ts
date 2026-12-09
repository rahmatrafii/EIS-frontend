"use client";

import { useEffect, useEffectEvent, useState } from "react";
import jsQR from "jsqr";

const CAMERA_CONSTRAINTS: MediaStreamConstraints[] = [
  {
    video: {
      facingMode: { ideal: "environment" },
      width: { ideal: 640 },
      height: { ideal: 480 },
    },
    audio: false,
  },
  { video: { facingMode: "environment" }, audio: false },
  { video: true, audio: false },
];

interface UseQrScannerProps {
  enabled: boolean;
  onScan: (code: string) => Promise<boolean>;
  onScanError: () => void;
}

export function useQrScanner({ enabled, onScan, onScanError }: UseQrScannerProps) {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const checkCode = useEffectEvent(onScan);
  const reportCameraError = useEffectEvent(onScanError);

  useEffect(() => {
    if (!enabled || !video) return;

    const preview = video;
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let cancelled = false;
    let stream: MediaStream | null = null;
    let frameId = 0;

    function stopCamera() {
      cancelAnimationFrame(frameId);
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
      preview.srcObject = null;
      setIsScanning(false);
    }

    async function handleCode(code: string) {
      const accepted = await checkCode(code);
      if (!accepted && !cancelled) await startCamera();
    }

    function scanFrame() {
      if (context && preview.readyState >= preview.HAVE_ENOUGH_DATA) {
        canvas.width = preview.videoWidth;
        canvas.height = preview.videoHeight;
        context.drawImage(preview, 0, 0);
        const image = context.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(image.data, image.width, image.height, {
          inversionAttempts: "dontInvert",
        });

        if (code?.data) {
          stopCamera();
          void handleCode(code.data);
          return;
        }
      }

      frameId = requestAnimationFrame(scanFrame);
    }

    async function startCamera() {
      const mediaDevices = navigator.mediaDevices;
      if (!mediaDevices?.getUserMedia) {
        reportCameraError();
        return;
      }

      for (const constraints of CAMERA_CONSTRAINTS) {
        let nextStream: MediaStream;
        try {
          nextStream = await mediaDevices.getUserMedia(constraints);
        } catch (error) {
          if (cancelled) return;
          if (error instanceof DOMException && error.name === "NotAllowedError") break;
          continue;
        }

        // The permission request can finish after the scanner has been closed.
        if (cancelled) {
          nextStream.getTracks().forEach((track) => track.stop());
          return;
        }

        stream = nextStream;
        preview.srcObject = stream;
        try {
          await preview.play();
        } catch {
          if (!cancelled) {
            stopCamera();
            reportCameraError();
          }
          return;
        }

        if (cancelled) return;
        setIsScanning(true);
        frameId = requestAnimationFrame(scanFrame);
        return;
      }

      reportCameraError();
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopCamera();
    };
  }, [enabled, video]);

  return { videoRef: setVideo, isScanning };
}
