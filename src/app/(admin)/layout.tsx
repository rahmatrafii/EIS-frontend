// src/app/(admin)/layout.tsx
"use client";

import type { ReactNode } from "react";
import { Work_Sans } from "next/font/google";
import AdminShell from "@/components/layout/admin/AdminShell";
import { useAdminAuth } from "@/hooks/admin/useAdminAuth";

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export default function AdminMainLayout({ children }: { children: ReactNode }) {
  const { adminUser, isLoading, error, checkAuth } = useAdminAuth();

  const adminThemeStyles = {
    fontFamily: "var(--font-work-sans), sans-serif",
    "--color-background": "#f8f9fa",
    "--color-primary": "#005d42",
    "--color-tertiary": "#005d3e",
    "--color-primary-fixed-dim": "#7bd8b1",
    "--color-surface-container-lowest": "#ffffff",
    "--color-surface-container-high": "#e7e8e9",
    "--color-surface-container": "#edeeef",
    "--color-surface-container-highest": "#e1e3e4",
    "--color-surface-container-low": "#f3f4f5",
    "--color-error": "#ba1a1a",
    "--color-on-primary": "#ffffff",
    "--color-on-surface": "#191c1d",
    "--color-on-surface-variant": "#3e4943",
    "--color-outline": "#6e7a73",
    "--color-outline-variant": "#bdc9c1",
    "--color-secondary": "#2b6954",
    "--color-secondary-container": "#adedd3",
    "--color-error-container": "#ffdad6",
    "--color-on-error": "#ffffff",
    "--color-inverse-surface": "#2e3132",
    "--color-primary-container": "#047857",
    "--color-surface": "#f8f9fa",
    "--color-on-tertiary": "#ffffff",
    "--color-on-secondary": "#ffffff",
    "--color-on-error-container": "#93000a",
  } as React.CSSProperties;

  if (isLoading) {
    return (
      <div
        className={`${workSans.variable} min-h-screen flex flex-col items-center justify-center`}
        style={{
          ...adminThemeStyles,
          backgroundColor: "var(--color-surface)",
          color: "var(--color-on-surface)",
        }}
      >
        <div
          className="animate-spin rounded-full h-10 w-10 border-b-2"
          style={{ borderColor: "var(--color-primary)" }}
        />
        <p className="mt-4 font-label-md text-label-md">Memverifikasi sesi administrator...</p>
      </div>
    );
  }

  if (error) {
    return (
      <main className={`${workSans.variable} grid min-h-dvh place-items-center p-4`} style={adminThemeStyles}>
        <div role="alert" className="w-full max-w-md space-y-3 rounded-2xl border border-outline-variant bg-white p-6">
          <h1 className="text-lg font-semibold">Sesi admin belum bisa diperiksa</h1>
          <p>{error}</p>
          <button type="button" className="rounded-xl bg-primary px-4 py-2 font-semibold text-on-primary" onClick={() => void checkAuth()}>
            Coba lagi
          </button>
        </div>
      </main>
    );
  }

  if (!adminUser) {
    return null;
  }

  return (
    <div
      className={`${workSans.variable} min-h-screen bg-background`}
      style={adminThemeStyles}
    >

      <AdminShell adminUser={adminUser}>{children}</AdminShell>
    </div>
  );
}
