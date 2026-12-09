"use client";

import { useEffect, type ReactNode } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { slideUp } from "@/lib/animations";

interface MediaBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  customHeader?: ReactNode;
  children: ReactNode;
}

export function MediaBottomSheet({ isOpen, onClose, title = "", customHeader, children }: MediaBottomSheetProps) {
  // Prevent background scrolling when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-on-background/40 backdrop-blur-sm"
          />

          {/* Bottom sheet */}
          <div className="fixed inset-x-0 bottom-0 z-50 flex flex-col justify-end mx-auto w-full max-w-container-max pointer-events-none sm:max-w-2xl sm:px-3">
            <motion.div
              key="sheet"
              variants={slideUp}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full bg-gradient-to-b from-white to-surface-container-low rounded-t-3xl relative pointer-events-auto shadow-[0_-8px_32px_rgba(0,0,0,0.12)] flex flex-col max-h-[min(90dvh,48rem)] overflow-hidden border-t border-outline-variant/10"
            >
              {/* Drag Handle / Visual cue */}
              <div className="w-full flex justify-center pt-4 pb-2 shrink-0">
                <div className="w-12 h-1.5 bg-outline-variant rounded-full" />
              </div>

              {/* Render custom header if provided, otherwise render the standard one */}
              {customHeader ? (
                customHeader
              ) : (
                <div className="flex shrink-0 items-start justify-between gap-3 px-edge-margin pb-2">
                  <h2 className="min-w-0 flex-1 text-balance [overflow-wrap:anywhere] text-heading-md text-on-surface">
                    {title}
                  </h2>
                  <button
                    onClick={onClose}
                    aria-label="Tutup"
                    className="size-11 shrink-0 flex items-center justify-center rounded-full bg-surface-container-high hover:bg-surface-variant transition-colors text-on-surface cursor-pointer select-none active:scale-95 duration-100"
                  >
                    <X className="w-4 h-4 text-on-surface" />
                  </button>
                </div>
              )}

              {/* Sheet content area */}
              <div className="min-h-0 w-full overflow-y-auto overscroll-contain px-edge-margin pb-visitor-safe">
                {children}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}
