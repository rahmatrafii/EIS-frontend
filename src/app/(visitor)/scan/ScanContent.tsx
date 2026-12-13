"use client";

import { APP_NAME } from "@/constants/env";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Camera, CameraOff, CheckCircle2, Keyboard } from "lucide-react";

import { useQrScanner } from "@/hooks/useQrScanner";
import { useCheckin } from "@/hooks/useCheckin";
import { useToast } from "@/stores/ToastContext";
import { QrScanner } from "@/components/visitor/QrScanner";
import { PageTransition } from "@/components/layout/PageTransition";
import styles from "@/components/visitor/visit.module.css";
import { ROUTES } from "@/constants/routes";
import { CHECK_IN_TIME_KEY } from "@/lib/exhibit-time";
import { cn } from "@/lib/cn";
import type { CheckinResult } from "@/types/tracking.types";

function saveCheckIn({ interaction, exhibit, learningContents, media }: CheckinResult) {
  sessionStorage.setItem("eis_current_exhibit", JSON.stringify(exhibit));
  sessionStorage.setItem("eis_current_interaction_id", String(interaction.id));
  sessionStorage.setItem("eis_current_learning_contents", JSON.stringify(learningContents ?? []));
  sessionStorage.setItem("eis_current_media", JSON.stringify(media ?? []));
  sessionStorage.setItem(CHECK_IN_TIME_KEY, JSON.stringify({
    exhibitId: exhibit.id, interactionId: interaction.id, startTime: interaction.startTime,
  }));
}

export function ScanContent() {
  const router = useRouter();
  const { toast } = useToast();
  const { checkin, isLoading: isCheckingIn, error: checkinError, setError: setCheckinError } = useCheckin();

  const [phase, setPhase] = useState<"scanning" | "manual" | "success" | "error">("scanning");
  const [manualCode, setManualCode] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [exhibit, setExhibit] = useState<CheckinResult["exhibit"] | null>(null);

  function finishCheckin(result: CheckinResult) {
    saveCheckIn(result);
    setExhibit(result.exhibit);
    setPhase("success");
  }

  const { videoRef, isScanning } = useQrScanner({
    enabled: phase === "scanning",
    onScan: async (code) => {
      const result = await checkin(code);
      if (!result) {
        toast.error("Kode QR tidak dikenali atau kandang tidak ditemukan.");
        return false;
      }
      finishCheckin(result);
      return true;
    },
    onScanError: () => setPhase("error"),
  });

  useEffect(() => {
    if (!exhibit) return;
    const timer = window.setTimeout(() => router.push(ROUTES.exhibit.detail(String(exhibit.id))), 2000);
    return () => window.clearTimeout(timer);
  }, [exhibit, router]);

  function switchMode(nextPhase: "scanning" | "manual") {
    setManualError(null);
    setCheckinError(null);
    setPhase(nextPhase);
  }

  async function handleManualSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCheckingIn) return;
    setManualError(null);
    setCheckinError(null);

    const cleanCode = manualCode.trim().toUpperCase();
    if (cleanCode.length < 3) {
      setManualError(cleanCode ? "Masukkan minimal 3 karakter." : "Masukkan kode kandang terlebih dahulu.");
      return;
    }

    const result = await checkin(cleanCode);
    if (result) finishCheckin(result);
  }

  const fieldError = manualError ?? checkinError;

  return (
    <PageTransition className={styles.page}>
      <main className={styles.wrap}>
        <header className={styles.topbar}>
          <Link href={ROUTES.home} className={styles.iconButton} aria-label="Kembali ke Beranda">
            <ArrowLeft aria-hidden="true" size={20} />
          </Link>
          <span className={styles.brand}>
            <Image src="/images/logo.svg" alt="" width={28} height={28} />
            {APP_NAME}
          </span>
        </header>

        <h1 className={cn(styles.title, styles.enter, "mb-5")}>Pindai QR kandang</h1>

        {phase === "scanning" && (
          <section className={cn(styles.cameraLayout, styles.enter)} aria-label="Pemindai QR">
            <QrScanner videoRef={videoRef} isScanning={isScanning} />
            <div className={cn(styles.panel, "grid gap-4 p-4 sm:p-6")}>
              <div className="space-y-2">
                <h2 className={styles.sectionTitle}>Arahkan kamera ke kode QR</h2>
                <p className={styles.muted}>Tempatkan kode di dalam bingkai. Kode QR ada di papan informasi kandang.</p>
              </div>
              <p role="status" className="flex items-center gap-2 text-sm font-semibold text-[var(--visit-green)]">
                <Camera aria-hidden="true" size={17} className="shrink-0" />
                {isCheckingIn ? "Mencari kandang…" : isScanning ? "Kamera siap" : "Menyiapkan kamera…"}
              </p>
              <button type="button" disabled={isCheckingIn} onClick={() => switchMode("manual")} className={styles.secondary}>
                <Keyboard aria-hidden="true" size={18} className="shrink-0" />
                Input kode manual
              </button>
            </div>
          </section>
        )}

        {phase === "manual" && (
          <form key="manual" onSubmit={handleManualSearch} method="post" noValidate className={cn(styles.panel, styles.enter, "mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-7")}>
            <div className="space-y-2">
              <h2 className={styles.sectionTitle}>Masukkan kode kandang</h2>
              <p id="manual-description" className={styles.muted}>Kode tertulis di bawah QR pada papan informasi kandang.</p>
            </div>
            <div className="grid gap-2">
              <label htmlFor="manual-input" className="text-sm font-semibold">Kode QR kandang</label>
              <input
                autoFocus
                id="manual-input"
                name="exhibitCode"
                type="text"
                maxLength={100}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="Contoh EXH-GAJAH-A3F9X"
                value={manualCode}
                aria-invalid={fieldError ? true : undefined}
                aria-describedby={fieldError ? "manual-description manual-error" : "manual-description"}
                disabled={isCheckingIn}
                onChange={(event) => {
                  setManualCode(event.target.value);
                  setManualError(null);
                  setCheckinError(null);
                }}
                className={styles.manualInput}
              />
              {fieldError && <p id="manual-error" role="alert" className="text-sm text-[#a02824]">{fieldError}</p>}
            </div>

            <button type="submit" disabled={isCheckingIn} className={styles.primary}>
              {isCheckingIn ? "Mencari kandang…" : "Cari kandang"}
              {!isCheckingIn && <ArrowRight aria-hidden="true" size={18} className="shrink-0" />}
            </button>
            <button type="button" disabled={isCheckingIn} onClick={() => switchMode("scanning")} className={styles.secondary}>
              <Camera aria-hidden="true" size={18} className="shrink-0" />
              Gunakan kamera
            </button>
          </form>
        )}

        {phase === "error" && (
          <section key="error" className={cn(styles.panel, styles.enter, "mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-7")} aria-labelledby="camera-error">
            <span className={styles.activityIcon}><CameraOff size={22} aria-hidden="true" /></span>
            <div className="space-y-2">
              <h2 id="camera-error" className={styles.sectionTitle}>Kamera belum bisa diakses</h2>
              <p className={styles.muted}>Periksa izin kamera di browser, lalu coba lagi. Kamu juga bisa mengetik kode kandang.</p>
            </div>
            <button type="button" onClick={() => switchMode("scanning")} className={styles.primary}>
              <Camera aria-hidden="true" size={18} className="shrink-0" />
              Coba kamera lagi
            </button>
            <button type="button" onClick={() => switchMode("manual")} className={styles.secondary}>
              <Keyboard aria-hidden="true" size={18} className="shrink-0" />
              Input kode manual
            </button>
          </section>
        )}

        {phase === "success" && exhibit && (
          <section key="success" className={cn(styles.panel, styles.enter, "mx-auto grid w-full max-w-lg gap-4 p-4 sm:p-7")} aria-labelledby="scan-result">
            <span className={styles.activityIcon}><CheckCircle2 aria-hidden="true" size={23} /></span>
            <div className="space-y-2" role="status">
              <h2 id="scan-result" className={cn(styles.sectionTitle, "[overflow-wrap:anywhere]")}>{exhibit.name}</h2>
              <p className={styles.muted}>Kandang ditemukan. Membuka materi satwa…</p>
            </div>
          </section>
        )}
      </main>
    </PageTransition>
  );
}
