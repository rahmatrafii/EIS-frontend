"use client";

import { cn } from "@/lib/cn";

interface QuizOptionProps {
  label: "A" | "B" | "C" | "D";
  text: string;
  isSelected: boolean;
  onSelect: () => void;
}

export function QuizOption({ label, text, isSelected, onSelect }: QuizOptionProps) {
  return (
    <button
      onClick={onSelect}
      type="button"
      aria-pressed={isSelected}
      className={cn(
        "flex min-h-12 w-full min-w-0 items-center gap-3 rounded-xl border border-outline-variant bg-white px-3 py-2.5 text-left sm:p-4 transition-all duration-200 cursor-pointer select-none active:scale-[0.99]",
        isSelected 
          ? "border-primary bg-primary/5 ring-1 ring-primary/20" 
          : "hover:border-primary/50"
      )}
    >
      <div
        className={cn(
          "w-8 h-8 rounded-full border-2 border-outline-variant flex items-center justify-center font-plus-jakarta-sans text-sm font-semibold text-outline transition-colors shrink-0",
          isSelected && "border-primary bg-primary text-on-primary"
        )}
      >
        {label}
      </div>
      <span className={cn(
        "min-w-0 [overflow-wrap:anywhere] font-inter text-sm leading-relaxed text-on-surface",
        isSelected && "font-semibold text-primary"
      )}>
        {text}
      </span>
    </button>
  );
}
