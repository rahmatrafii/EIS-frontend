"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Award, CalendarDays, Check, Clock3, Gamepad2, Headphones, Image as ImageIcon, PawPrint, Video } from "lucide-react";

import { VisitScoreComparison } from "@/components/visitor/VisitScoreComparison";
import { APP_NAME } from "@/constants/env";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { formatInteractionDuration, formatVisitTime } from "@/lib/exhibit-time";
import { getSessionAnalytics } from "@/services/analytics.service";
import { getCurrentSessions } from "@/services/session.service";
import type { SessionAnalytics } from "@/types/analytics.types";

import styles from "./visit-result.module.css";
import visit from "@/components/visitor/visit.module.css";

const visitDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
});
const retentionDateFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric", month: "long", timeZone: "Asia/Jakarta",
});
const mediaTypes = [
  { key: "audio", countKey: "audioCount", id: "AUDIO", label: "Audio", icon: Headphones },
  { key: "video", countKey: "videoCount", id: "VIDEO", label: "Video", icon: Video },
  { key: "visual", countKey: "infographicCount", id: "IMAGE_INFOGRAPHIC", label: "Infografis", icon: ImageIcon },
  { key: "interactive", countKey: "labCount", id: "INTERACTIVE_LAB", label: "Lab interaktif", icon: Gamepad2 },
] as const;

function formatRetentionDate(checkOut: string | null, days: number) {
  const day = new Date(checkOut ?? "");
  if (!Number.isFinite(day.getTime())) return "Belum tersedia";
  day.setUTCDate(day.getUTCDate() + days);
  return retentionDateFormat.format(day);
}

function formatExhibitTime(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  return hours ? `${hours} jam ${Math.floor((seconds % 3600) / 60)} menit` : formatInteractionDuration(seconds);
}

export function VisitResultContent() {
  const sessionId = useSearchParams().get("session_id");
  return <VisitResultDetails key={sessionId ?? "latest"} sessionId={sessionId} />;
}

function VisitResultDetails({ sessionId }: { sessionId: string | null }) {
  const [analytics, setAnalytics] = useState<SessionAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadData() {
      try {
        let target = sessionId;
        if (target === null) {
          const current = await getCurrentSessions(signal);
          if (signal.aborted) return;
          if (!current.success) {
            setErrorMsg(current.error.message);
            return;
          }
          target = current.data.latestCompletedSession?.id.toString() ?? null;
        }

        if (target === null) {
          setErrorMsg("Belum ada kunjungan yang selesai.");
          return;
        }
        if (!/^\d+$/.test(target) || !Number.isSafeInteger(Number(target)) || Number(target) <= 0) {
          setErrorMsg("ID kunjungan tidak valid.");
          return;
        }

        const result = await getSessionAnalytics(target, signal);
        if (signal.aborted) return;
        if (!result.success) {
          setErrorMsg(result.error.message || "Ringkasan kunjungan belum bisa dimuat.");
        } else if (!result.data.isCompleted) {
          setErrorMsg("Kunjungan ini masih berlangsung.");
        } else {
          setAnalytics(result.data);
        }
      } catch {
        if (!signal.aborted) setErrorMsg("Koneksi internet bermasalah. Silakan coba lagi.");
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }

    const timer = window.setTimeout(loadData, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [attempt, sessionId]);

  const visitDate = analytics ? Date.parse(analytics.visitDate) : NaN;
  const checkIn = formatVisitTime(analytics?.checkInAt);
  const checkOut = formatVisitTime(analytics?.checkOutAt);
  const timeRange = checkIn && checkOut ? `${checkIn.replace(/ WIB$/, "")} – ${checkOut}` : checkIn ?? checkOut;
  const favorite = mediaTypes.find(media => media.id === analytics?.favoriteMedia)?.label;

  return (
    <main lang="id" className={cn(visit.page, styles.page)}>
      <div className={cn(visit.wrap, styles.wrap)}>
        <header className={styles.topbar}>
          <span className={cn(visit.brand, styles.brand)}>
            <Image src="/images/logo.svg" alt="" width={28} height={28} /> {APP_NAME}
          </span>
          {analytics && <p className={styles.finished}><Check aria-hidden="true" size={15} /> Kunjungan selesai</p>}
        </header>
        <section className={styles.hero} aria-labelledby="visit-result-title">
          <div className={styles.heroCopy}>
            <h1 id="visit-result-title">Hasil kunjungan</h1>
            {Number.isFinite(visitDate) && <p><CalendarDays aria-hidden="true" size={16} /> {visitDateFormat.format(visitDate)}</p>}
            {timeRange && <p><Clock3 aria-hidden="true" size={16} /> {timeRange}</p>}
          </div>
          <div aria-hidden="true" className={styles.habitat}>
            <Image src="/images/welcome/rainforest.webp" alt="" fill unoptimized className={styles.forest} />
            <Image src="/images/welcome/tiger.webp" alt="" width={180} height={182} sizes="(min-width: 720px) 132px, 84px" className={styles.tiger} />
          </div>
        </section>

        {isLoading || !analytics ? (
          <section className={cn(styles.panel, styles.enter)} aria-labelledby={isLoading ? undefined : "visit-result-state"}>
            {isLoading ? <p role="status" className={styles.muted}>Memuat hasil kunjungan…</p> : (
              <>
                <h2 id="visit-result-state">Ringkasan belum tersedia</h2>
                <p role="alert" className={styles.muted}>{errorMsg}</p>
                <div className={styles.actions}>
                  <button type="button" className={visit.primary} onClick={() => {
                    setIsLoading(true);
                    setErrorMsg(null);
                    setAttempt(current => current + 1);
                  }}>Coba lagi</button>
                  <Link href={ROUTES.home} className={visit.secondary}>Kembali ke beranda</Link>
                </div>
              </>
            )}
          </section>
        ) : (
          <div className={cn(styles.summary, styles.enter)}>
            <dl className={styles.stats} aria-label="Ringkasan aktivitas">
              <div><dt><PawPrint aria-hidden="true" size={17} /> Kunjungan kandang</dt><dd>{analytics.totalExhibitsVisited}</dd></div>
              <div><dt><Clock3 aria-hidden="true" size={17} /> Waktu di kandang</dt><dd>{formatExhibitTime(analytics.totalDurationSeconds)}</dd></div>
            </dl>

            <div className={cn(styles.columns, styles.scoreColumns)}>
              <VisitScoreComparison before={analytics.preTestScore} after={analytics.postTestScore} />
              <section className={cn(styles.panel, styles.eis)} aria-labelledby="visit-eis">
                <h2 id="visit-eis">Skor EIS sementara</h2>
                {analytics.eisPreview ? (
                  <>
                    <p className={styles.eisScore}><strong>{analytics.eisPreview.score}</strong> / 100</p>
                    <p className={styles.grade}><Award aria-hidden="true" size={15} /> Predikat {analytics.eisPreview.grade}</p>
                    <p className={styles.muted}>Skor final mencakup hasil kuis lanjutan.</p>
                  </>
                ) : <p className={styles.muted}>Skor EIS belum tersedia.</p>}
              </section>
            </div>

            <div className={styles.columns}>
              <section className={styles.panel} aria-labelledby="visited-exhibits">
                <h2 id="visited-exhibits">Kandang yang dikunjungi</h2>
                {analytics.visitedExhibits.length === 0 ? <p className={styles.muted}>Belum ada kandang yang tercatat.</p> : (
                  <ul className={styles.exhibits}>
                    {analytics.visitedExhibits.map((exhibit, index) => {
                      const usedMedia = mediaTypes.filter(media => exhibit.mediaClicked?.[media.key]);
                      return (
                        <li key={`${exhibit.id}:${index}`}>
                          <span className={styles.exhibitIcon}><PawPrint aria-hidden="true" size={18} /></span>
                          <div>
                            <h3>{exhibit.name}</h3>
                            <p className={styles.exhibitDetails}>
                              {exhibit.zone && <span>{exhibit.zone}</span>}
                              <span>{formatInteractionDuration(exhibit.durationSeconds)}</span>
                            </p>
                            {usedMedia.length > 0 && (
                              <ul className={styles.tags} aria-label="Media yang digunakan di kandang">
                                {usedMedia.map(media => <li key={media.key}>{media.label}</li>)}
                              </ul>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <div className={styles.pile}>
                <section className={styles.panel} aria-labelledby="visit-media">
                  <h2 id="visit-media">Media yang digunakan</h2>
                  <ul className={styles.media}>
                    {mediaTypes.map(({ countKey, label, icon: Icon }) => (
                      <li key={countKey}><Icon aria-hidden="true" size={18} /><span>{label}</span><strong>{analytics.mediaEngagement[countKey]}</strong></li>
                    ))}
                  </ul>
                  {favorite && <p className={styles.muted}>Paling sering dibuka: <strong>{favorite}</strong></p>}
                </section>
                <section className={cn(styles.panel, styles.retention)} aria-labelledby="visit-retention">
                  <h2 id="visit-retention">Jadwal kuis lanjutan</h2>
                  <dl className={styles.schedule}>
                    <div><dt>7 hari setelah kunjungan</dt><dd>{formatRetentionDate(analytics.checkOutAt, 7)}</dd></div>
                    <div><dt>30 hari setelah kunjungan</dt><dd>{formatRetentionDate(analytics.checkOutAt, 30)}</dd></div>
                  </dl>
                </section>
              </div>
            </div>

            <footer className={styles.actions}>
              <Link href={ROUTES.home} className={visit.secondary}>Kembali ke beranda</Link>
              <Link href={`${ROUTES.score}?session_id=${analytics.sessionId}`} className={visit.primary}>
                Lihat skor EIS <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </footer>
          </div>
        )}
      </div>
    </main>
  );
}
