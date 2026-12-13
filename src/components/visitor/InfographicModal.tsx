"use client";

import { MediaImage } from "@/components/ui/MediaImage";
import { useState, useRef, useEffect } from "react";
import { Maximize2, Minus, Plus } from "lucide-react";
import styles from "./media-sheet.module.css";
import { MediaBottomSheet } from "./MediaBottomSheet";

interface InfographicModalProps {
  isOpen: boolean;
  onClose: () => void;
  exhibitName: string;
  imageUrl?: string;
}

export function InfographicModal({ isOpen, onClose, exhibitName, imageUrl }: InfographicModalProps) {
  const [scale, setScale] = useState(1);
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const [imageShape, setImageShape] = useState<{ src: string; ratio: number } | null>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isPinching, setIsPinching] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const initialDistanceRef = useRef(0);
  const initialScaleRef = useRef(1);
  const startTouchRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef(0);

  // Reset zoom on close
  useEffect(() => {
    if (!isOpen) {
      const timer = setTimeout(() => {
        setScale(1);
        setPosition({ x: 0, y: 0 });
        setIsDragging(false);
        setIsPinching(false);
        setFailedImage(null);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!imageUrl || !containerRef.current) return;

    // Handle double tap
    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 300) {
        // Double tap!
        if (scale > 1) {
          setScale(1);
          setPosition({ x: 0, y: 0 });
        } else {
          setScale(2.5);
          setPosition({ x: 0, y: 0 });
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      // Start panning
      setIsDragging(true);
      startTouchRef.current = {
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y,
      };
    } else if (e.touches.length === 2) {
      setIsPinching(true);
      setIsDragging(false);
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      initialDistanceRef.current = Math.hypot(dx, dy);
      initialScaleRef.current = scale;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!imageUrl || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const containerWidth = rect.width;
    const containerHeight = rect.height;

    if (e.touches.length === 1 && isDragging && scale > 1) {
      // Pan
      let newX = e.touches[0].clientX - startTouchRef.current.x;
      let newY = e.touches[0].clientY - startTouchRef.current.y;

      // Calculate boundaries based on scale
      const maxTx = (containerWidth * (scale - 1)) / 2;
      const maxTy = (containerHeight * (scale - 1)) / 2;

      newX = Math.max(-maxTx, Math.min(maxTx, newX));
      newY = Math.max(-maxTy, Math.min(maxTy, newY));

      setPosition({ x: newX, y: newY });
    } else if (e.touches.length === 2 && isPinching) {
      // Pinch
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const distance = Math.hypot(dx, dy);
      
      let newScale = initialScaleRef.current * (distance / Math.max(1, initialDistanceRef.current));
      newScale = Math.max(1, Math.min(4, newScale));
      
      setScale(newScale);

      // Clamp position with the new scale
      const maxTx = (containerWidth * (newScale - 1)) / 2;
      const maxTy = (containerHeight * (newScale - 1)) / 2;

      setPosition(prev => ({
        x: Math.max(-maxTx, Math.min(maxTx, prev.x)),
        y: Math.max(-maxTy, Math.min(maxTy, prev.y))
      }));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length === 0) {
      setIsDragging(false);
      setIsPinching(false);
      if (scale <= 1.05) {
        setScale(1);
        setPosition({ x: 0, y: 0 });
      }
    } else if (e.touches.length === 1) {
      setIsPinching(false);
      setIsDragging(true);
      startTouchRef.current = {
        x: e.touches[0].clientX - position.x,
        y: e.touches[0].clientY - position.y,
      };
    }
  };


  function zoom(value: number) {
    setScale(Math.max(1, Math.min(4, value)));
    setPosition({ x: 0, y: 0 });
  }

  return (
    <MediaBottomSheet isOpen={isOpen} onClose={onClose} title={`Infografis ${exhibitName}`}>
      {!imageUrl || failedImage === imageUrl ? (
        <p role="status" className={styles.muted}>{imageUrl ? "Infografis belum bisa dimuat." : "Infografis belum tersedia."}</p>
      ) : (
        <div className={styles.stack}>
          <div
            ref={containerRef}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            onTouchCancel={handleTouchEnd}
            role="region" aria-label="Pratinjau infografis" tabIndex={scale > 1 ? 0 : undefined}
            onKeyDown={event => {
              const directions: Record<string, [number, number]> = { ArrowLeft: [32, 0], ArrowRight: [-32, 0], ArrowUp: [0, 32], ArrowDown: [0, -32] };
              const direction = directions[event.key];
              const bounds = containerRef.current;
              if (!direction || !bounds || scale <= 1) return;
              event.preventDefault();
              const maxX = (bounds.clientWidth * (scale - 1)) / 2;
              const maxY = (bounds.clientHeight * (scale - 1)) / 2;
              setPosition(previous => ({
                x: Math.max(-maxX, Math.min(maxX, previous.x + direction[0])),
                y: Math.max(-maxY, Math.min(maxY, previous.y + direction[1])),
              }));
            }}
            className={styles.artwork}
            style={{ aspectRatio: imageShape?.src === imageUrl ? imageShape.ratio : undefined }}
          >
            <MediaImage
              fill sizes="(max-width: 640px) 95vw, 448px" src={imageUrl} alt={`Infografis ${exhibitName}`}
              onLoad={event => {
                const { naturalWidth, naturalHeight } = event.currentTarget;
                if (naturalHeight > 0) setImageShape({ src: imageUrl, ratio: naturalWidth / naturalHeight });
              }}
              onError={() => setFailedImage(imageUrl)}
              style={{ transform: `translate(${position.x}px, ${position.y}px) scale(${scale})` }}
              data-moving={isPinching || isDragging} draggable={false}
            />
          </div>
          <div className={styles.controls}>
            <button type="button" aria-label="Perkecil gambar" className={styles.round} disabled={scale <= 1} onClick={() => zoom(scale - 0.5)}><Minus aria-hidden="true" size={20} /></button>
            <button type="button" aria-label="Kembalikan ukuran awal" className={styles.round} disabled={scale <= 1} onClick={() => zoom(1)}><Maximize2 aria-hidden="true" size={18} /></button>
            <button type="button" aria-label="Perbesar gambar" className={styles.round} disabled={scale >= 4} onClick={() => zoom(scale + 0.5)}><Plus aria-hidden="true" size={20} /></button>
          </div>
        </div>
      )}
    </MediaBottomSheet>
  );
}
