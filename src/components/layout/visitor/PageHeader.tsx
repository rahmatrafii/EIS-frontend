// src/components/layout/visitor/PageHeader.tsx
"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/cn";

interface PageHeaderProps {
  title?: string;
  backHref?: string;
  className?: string;
  onBack?: () => void;
  centerTitle?: boolean;
}

export function PageHeader({ title, backHref, className, onBack, centerTitle = false }: PageHeaderProps) {
  const router = useRouter();

  function handleBack() {
    if (onBack) {
      onBack();
    } else if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  }

  return (
    <nav className={cn("relative z-10 flex w-full min-w-0 items-center gap-2", centerTitle && "grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]", className)}>
      <button
        type="button"
        onClick={handleBack}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-on-primary transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white active:scale-95"
        aria-label="Kembali"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
      </button>
      {title && (
        <h1
          className={cn(
            "min-w-0 text-balance break-words font-plus-jakarta-sans text-lg font-bold text-on-primary",
            centerTitle && "text-center"
          )}
        >
          {title}
        </h1>
      )}
    </nav>
  );
}
