// src/app/(visitor)/layout.tsx
"use client";

import { useEffect, type ReactNode } from "react";
import { MobileShell } from "@/components/layout/visitor/MobileShell";
import { TOKEN_KEY } from "@/lib/token";
import { recoverVisitorSession } from "@/lib/visitor-session";

export default function VisitorLayout({ children }: { children: ReactNode }) {
  useEffect(() => {
    function syncSession(event: StorageEvent) {
      if (event.storageArea === localStorage && (event.key === TOKEN_KEY || event.key === null)) {
        recoverVisitorSession(null);
      }
    }

    window.addEventListener("storage", syncSession);
    recoverVisitorSession(null);
    return () => window.removeEventListener("storage", syncSession);
  }, []);

  return (
    <MobileShell>
      {children}
    </MobileShell>
  );
}
