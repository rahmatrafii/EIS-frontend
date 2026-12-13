// src/app/(visitor)/home/HomeContent.tsx
"use client";

import { APP_NAME } from "@/constants/env";
import { formatInteractionDuration } from "@/lib/exhibit-time";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Binoculars, Compass, LogOut, MapPin, PawPrint, RefreshCw, ScanLine } from "lucide-react";

import { getUserProfile } from "@/services/auth.service";
import { getCurrentSessions, startSession } from "@/services/session.service";
import { getSessionAnalytics } from "@/services/analytics.service";
import { getRetentionStatus } from "@/services/quiz.service";
import { ROUTES } from "@/constants/routes";
import { PageTransition } from "@/components/layout/PageTransition";
import { SessionTimer } from "@/components/visitor/SessionTimer";
import { ExhibitCatalog } from "@/components/visitor/ExhibitCatalog";
import { VisitorConfirmDialog } from "@/components/visitor/VisitorConfirmDialog";
import { RetentionStatusCard } from "@/components/visitor/RetentionStatusCard";
import styles from "@/components/visitor/visit.module.css";
import home from "./home.module.css";
import { VisitGuide, WildlifePortrait, WildlifeQuiz } from "./WildlifeExplorer";
import { HomeSectionLink } from "./HomeSectionLink";
import { clearActiveSessionId, saveActiveSessionId } from "@/lib/token";
import { cn } from "@/lib/cn";
import { useToast } from "@/stores/ToastContext";

import type { UserProfile } from "@/types/user.types";
import type { VisitSession } from "@/types/session.types";
import type { SessionAnalytics } from "@/types/analytics.types";
import type { RetentionStatus } from "@/types/quiz.types";
import type { ApiResult } from "@/types/api.types";

export function HomeContent() {
  const router = useRouter();

  // State bindings for fetched data
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeSession, setActiveSession] = useState<VisitSession | null>(null);
  const [analytics, setAnalytics] = useState<SessionAnalytics | null>(null);
  const [latestCompletedId, setLatestCompletedId] = useState<number | null>(null);
  const [retention, setRetention] = useState<ApiResult<RetentionStatus> | null>(null);
  const [retentionAttempt, setRetentionAttempt] = useState(0);
  const [dashboardAttempt, setDashboardAttempt] = useState(0);

  // Layout states
  const [isLoadingData, setIsLoadingData] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showEndConfirm, setShowEndConfirm] = useState<boolean>(false);
  const [isStartingNewVisit, setIsStartingNewVisit] = useState<boolean>(false);
  const { toast } = useToast();

  const loadDashboardData = useCallback(async (signal: AbortSignal) => {
    setIsLoadingData(true);
    setErrorMsg(null);

    try {
      const [profileRes, historyRes] = await Promise.all([
        getUserProfile(signal),
        getCurrentSessions(signal),
      ]);
      if (signal.aborted) return;

      // Handle user profile response
      if (profileRes.success) {
        setProfile(profileRes.data);
      } else {
        setErrorMsg(profileRes.error.message || "Gagal memuat profil pengguna.");
        return;
      }

      if (!historyRes.success) {
        setErrorMsg(historyRes.error.message || "Gagal memuat riwayat kunjungan.");
        return;
      }

      // Identify the session to display (active, or most recent completed)
      const { activeSession: ongoingSession, latestCompletedSession: latestCompleted } = historyRes.data;
      const displaySession = ongoingSession ?? latestCompleted ?? null;
      setLatestCompletedId(latestCompleted?.id ?? null);
      setActiveSession(displaySession);
      if (ongoingSession) {
        saveActiveSessionId(String(ongoingSession.id));
      } else {
        clearActiveSessionId();
      }

      if (displaySession) {
        const analyticsRes = await getSessionAnalytics(displaySession.id, signal);
        if (!signal.aborted) setAnalytics(analyticsRes.success ? analyticsRes.data : null);
      } else {
        setAnalytics(null);
      }

    } catch (err) {
      if (!signal.aborted) {
        console.error("Dashboard error:", err);
        setErrorMsg("Gagal memuat dashboard.");
      }
    } finally {
      if (!signal.aborted) setIsLoadingData(false);
    }
  }, []);

  const handleStartNewVisit = async () => {
    setIsStartingNewVisit(true);
    try {
      clearActiveSessionId();
      const result = await startSession();
      if (result.success) {
        saveActiveSessionId(result.data.id.toString());
        router.push(ROUTES.quiz.preZoo);
      } else {
        toast.error(result.error?.message || "Gagal memulai kunjungan baru.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Terjadi kesalahan sistem saat memulai sesi baru.");
    } finally {
      setIsStartingNewVisit(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => void loadDashboardData(controller.signal), 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [dashboardAttempt, loadDashboardData]);

  useEffect(() => {
    if (latestCompletedId === null) return;
    const controller = new AbortController();
    void getRetentionStatus([latestCompletedId], controller.signal).then(result => {
      if (!controller.signal.aborted) setRetention(result);
    });
    return () => controller.abort();
  }, [latestCompletedId, retentionAttempt]);

  useEffect(() => {
    if (isLoadingData || errorMsg) return;
    const sectionId = window.location.hash.slice(1);
    if (sectionId) document.getElementById(sectionId)?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [isLoadingData, errorMsg]);

  // Formatting dates & labels cleanly
  const hasActiveVisit = Boolean(activeSession && !activeSession.isCompleted);
  const greetingName = profile?.name ? profile.name.split(" ")[0] : "Penjelajah";
  
  // Calculate localized check-in hour formatting
  const checkInHourFormatted = activeSession?.checkInAt
    ? new Date(activeSession.checkInAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }) + " WIB"
    : undefined;

  const visitedExhibitsList = analytics?.visitedExhibits || [];

  const preTestScore = activeSession?.preScore ?? analytics?.preTestScore ?? null;
  const canScan = hasActiveVisit && preTestScore !== null;
  const visitAction = canScan
    ? {
        title: "Ayo pindai QR!",
        description: "Cari kode QR di depan kandang. Pindai untuk membuka cerita satwa, kuis, dan permainan.",
        label: "Buka kamera",
        onClick: () => router.push(ROUTES.scan),
      }
    : hasActiveVisit
      ? {
          title: "Ayo lanjutkan petualangan!",
          description: "Selesaikan kuis awal, lalu kamu bisa memindai kode QR di kandang.",
          label: "Lanjutkan kuis awal",
          onClick: () => router.push(ROUTES.quiz.preZoo),
        }
      : {
          title: "Siap bertemu satwa?",
          description: "Jawab kuis singkat, lalu jelajahi kandang dan temukan cerita di balik setiap kode QR.",
          label: isStartingNewVisit ? "Menyiapkan sesi…" : "Mulai kunjungan baru",
          onClick: handleStartNewVisit,
        };

  const schedules = retention?.success
    ? retention.data.schedules.filter(schedule => schedule.sessionId === latestCompletedId)
    : [];
  const hasQuizNotes = preTestScore !== null || latestCompletedId !== null;
  const hasVisitNotes = visitedExhibitsList.length > 0 || hasQuizNotes;

  return (
    <PageTransition className={cn(styles.page, home.page)}>
      <main className={cn(styles.wrap, home.wrap)}>
        <header className={cn(styles.topbar, home.topbar)}>
          <div className={cn(styles.brand, home.brand)}>
            <Image src="/images/logo.svg" alt="" width={34} height={34} />
            {APP_NAME}
          </div>
          {profile && (
            <Link href={ROUTES.profile} className={styles.profile} aria-label="Profil Pengguna">
              {greetingName.charAt(0).toUpperCase()}
            </Link>
          )}
        </header>

        {isLoadingData || errorMsg ? (
          <section className={cn(styles.enter, "py-5 sm:py-7")}>
            {isLoadingData ? (
              <p className={styles.muted} role="status">Menyiapkan beranda…</p>
            ) : (
              <>
                <h1 className={styles.sectionTitle}>Beranda belum bisa dimuat</h1>
                <p role="alert" className={cn(styles.muted, "mt-2")}>{errorMsg}</p>
                <button type="button" onClick={() => setDashboardAttempt(attempt => attempt + 1)} className={cn(styles.primary, "mt-4")}>
                  <RefreshCw aria-hidden="true" size={17} />
                  Coba lagi
                </button>
              </>
            )}
          </section>
        ) : (
          <>
            <section id="mulai-kunjungan" tabIndex={-1} className={cn(home.hero, styles.enter)} aria-labelledby="home-title">
              <Image src="/images/welcome/foliage.webp" alt="" width={600} height={360} unoptimized className={home.heroFoliage} />
              <div className={home.heroBody}>
                <header>
                  <p className={home.greeting}>Halo, {greetingName}!</p>
                  <h1 id="home-title" className={home.title}>{visitAction.title}</h1>
                </header>
                <p className={home.description}>{visitAction.description}</p>

                <div className={home.actions}>
                  <button
                    type="button"
                    onClick={visitAction.onClick}
                    disabled={!hasActiveVisit && isStartingNewVisit}
                    className={cn(styles.primary, home.primary)}
                  >
                    {visitAction.label}
                    {canScan ? <ScanLine aria-hidden="true" size={20} /> : <ArrowRight aria-hidden="true" size={20} />}
                  </button>
                  {canScan && (
                    <button
                      type="button"
                      aria-haspopup="dialog"
                      onClick={() => setShowEndConfirm(true)}
                      className={cn(styles.textButton, home.endVisit)}
                    >
                      <LogOut aria-hidden="true" size={16} />
                      Akhiri Kunjungan
                    </button>
                  )}
                </div>
                {activeSession && (
                  <div className={home.session}>
                    <SessionTimer
                      checkInAt={activeSession.checkInAt}
                      checkInLabel={checkInHourFormatted}
                      isCompleted={activeSession.isCompleted}
                    />
                  </div>
                )}
              </div>
              <WildlifePortrait />
            </section>

            <nav className={home.shortcuts} aria-label="Jelajahi beranda">
              <HomeSectionLink href="#jelajahi-kandang">
                <span className={home.shortcutIcon}><MapPin aria-hidden="true" size={20} /></span>
                Pilih zona
              </HomeSectionLink>
              <HomeSectionLink href="#tebak-satwa">
                <span className={home.shortcutIcon}><Binoculars aria-hidden="true" size={20} /></span>
                Main tebak satwa
              </HomeSectionLink>
              <HomeSectionLink href="#panduan-kunjungan">
                <span className={home.shortcutIcon}><Compass aria-hidden="true" size={20} /></span>
                Panduan kunjungan
              </HomeSectionLink>
            </nav>

            <ExhibitCatalog preview />

            <WildlifeQuiz />

            {hasVisitNotes && (
              <section className={cn(home.notes, styles.enter)} aria-labelledby="home-notes">
                <h2 id="home-notes" className={home.notesTitle}>Catatan kunjungan</h2>
                <div className={home.notesGrid}>
                  {visitedExhibitsList.length > 0 && (
                    <section className={home.noteSection} aria-labelledby="home-exhibits">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                        <h3 id="home-exhibits" className={styles.sectionTitle}>Kandang dikunjungi</h3>
                        <span className={styles.muted}>{visitedExhibitsList.length} kandang</span>
                      </div>

                      <ul className="mt-1">
                        {visitedExhibitsList.map((exhibit, index) => (
                          <li key={`${exhibit.id ?? "exhibit"}-${index}`} className={styles.visitRow}>
                            <span aria-hidden="true" className={styles.activityIcon}><PawPrint size={21} /></span>
                            <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                              <h4 className="font-plus-jakarta-sans font-bold">{exhibit.name}</h4>
                              <p className={cn(styles.muted, "flex flex-wrap gap-x-2")}>
                                {exhibit.zone && <span>{exhibit.zone}</span>}
                                {exhibit.visitedAt && <span className="whitespace-nowrap">{exhibit.visitedAt}</span>}
                              </p>
                            </div>
                            <div className="ml-auto text-right">
                              <span className={cn(styles.muted, "block")}>Durasi</span>
                              <span className="text-sm font-semibold tabular-nums">
                                {formatInteractionDuration(exhibit.durationSeconds)}
                              </span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {hasQuizNotes && <div className={home.summary}>
                    {preTestScore !== null && (
                      <section className={cn(home.noteSection, "grid gap-3")} aria-labelledby="home-initial-score">
                        <h3 id="home-initial-score" className={styles.sectionTitle}>Skor kuis awal</h3>
                        <p className="font-plus-jakarta-sans font-extrabold leading-none tabular-nums text-[var(--visit-green)]">
                          <strong className="text-[2.5rem]">{preTestScore}</strong>
                          <span className={styles.muted}> / 100</span>
                        </p>
                        <meter className={cn(styles.scoreMeter, "max-w-md")} min={0} max={100} value={preTestScore} aria-label="Skor kuis awal" />
                        <p className={styles.muted}>Bandingkan skormu setelah mengerjakan kuis akhir.</p>
                      </section>
                    )}

                    {latestCompletedId !== null && <section className={home.noteSection} aria-labelledby="home-follow-up">
                      <h3 id="home-follow-up" className={styles.sectionTitle}>Kuis lanjutan</h3>
                      <div className="mt-2" aria-live="polite">
                        {!retention ? (
                          <p className={styles.muted}>Memuat jadwal kuis…</p>
                        ) : !retention.success ? (
                          <>
                            <p className={styles.muted}>Jadwal kuis belum bisa dimuat.</p>
                            <button type="button" onClick={() => {
                              setRetention(null);
                              setRetentionAttempt(attempt => attempt + 1);
                            }} className={styles.textButton}>
                              Coba muat lagi
                            </button>
                          </>
                        ) : schedules.length === 0 ? (
                          <p className={styles.muted}>Belum ada jadwal.</p>
                        ) : (
                          <div>
                            <RetentionStatusCard label="H+7" title="Kuis 1 Minggu" schedule={schedules.find(item => item.quizType === "RETENTION_1W")} />
                            <RetentionStatusCard label="H+30" title="Kuis 1 Bulan" schedule={schedules.find(item => item.quizType === "RETENTION_1M")} />
                          </div>
                        )}
                      </div>
                    </section>}
                  </div>}
                </div>
              </section>
            )}
            <VisitGuide />
          </>
        )}
      </main>

      <VisitorConfirmDialog
        isOpen={showEndConfirm}
        title="Akhiri Kunjungan?"
        description="Kamu akan diarahkan ke kuis akhir untuk menyelesaikan kunjungan."
        icon={LogOut}
        confirmLabel="Ya, Mulai Kuis Akhir"
        onClose={() => setShowEndConfirm(false)}
        onConfirm={() => router.push(ROUTES.quiz.postZoo)}
      />
    </PageTransition>
  );
}
