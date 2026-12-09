import type { ReactNode } from "react";

interface MobileShellProps {
  children: ReactNode;
}

export function MobileShell({ children }: MobileShellProps) {
  return (
    <div className="flex min-h-dvh w-full justify-center bg-surface-container-low">
      <div className="relative flex min-h-dvh w-full min-w-0 max-w-container-max flex-col bg-background text-on-background sm:max-w-[850px] sm:border-x sm:border-outline-variant/20 sm:shadow-xl lg:max-w-[960px]">
        {children}
      </div>
    </div>
  );
}

