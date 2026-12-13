// src/components/layout/admin/AdminShell.tsx
"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import type { ReactNode } from "react";
import type { UserProfile } from "@/types/user.types";

interface AdminShellProps {
  children: ReactNode;
  adminUser: UserProfile;
}

export default function AdminShell({ children, adminUser }: AdminShellProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <div className="flex min-h-dvh">
      <Sidebar isCollapsed={isCollapsed} onToggle={() => setIsCollapsed(!isCollapsed)} />
      <div
        className={`ml-14 flex h-dvh min-w-0 flex-1 flex-col motion-safe:transition-[margin] motion-safe:duration-200 motion-safe:ease-out ${isCollapsed ? "md:ml-[78px]" : "md:ml-[260px]"}`}
        id="main-content"
      >
        <Topbar adminUser={adminUser} />
        <main
          className="min-w-0 flex-1 overflow-y-auto p-3 sm:p-6"
          style={{ backgroundColor: "var(--color-surface-container-low)" }}
        >
          <div data-route-content="admin" className="max-w-[1440px] mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
