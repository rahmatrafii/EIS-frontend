import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

interface PageTransitionProps {
  children: ReactNode;
  className?: string;
}

export function PageTransition({ children, className }: PageTransitionProps) {
  return (
    <div
      data-route-content
      className={cn("flex flex-col flex-1 h-full min-h-[inherit] w-full", className)}
    >
      {children}
    </div>
  );
}

