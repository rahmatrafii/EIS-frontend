"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HistoryPagination } from "@/components/ui/HistoryPagination";
import { RetentionStatusCard } from "@/components/visitor/RetentionStatusCard";
import { VisitorOverview, VisitorOverviewState } from "@/components/visitor/VisitorOverview";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { formatVisitTime } from "@/lib/exhibit-time";
import { formatVisitorDate } from "@/lib/visitor-date";
import { getUserProfile } from "@/services/auth.service";
import { getRetentionStatus } from "@/services/quiz.service";
import { getSessionHistory, SESSION_PAGE_SIZE } from "@/services/session.service";
import type { RetentionScheduleDetail } from "@/types/quiz.types";
import type { VisitSession } from "@/types/session.types";

import styles from "@/components/visitor/visitor-overview.module.css";
import visit from "@/components/visitor/visit.module.css";

const quizPeriods = [
  { type: "RETENTION_1W", label: "H+7" },
  { type: "RETENTION_1M", label: "H+30" },
] as const;
const targetOf = (schedule: RetentionScheduleDetail) =>
  Date.parse(schedule.status === "SENT" ? schedule.expiresAt ?? "" : schedule.scheduledAt);

export function RetentionStatusContent() {
  const [email, setEmail] = useState<string | null>(null);
  const [sessions, setSessions] = useState<VisitSession[]>([]);
  const [schedules, setSchedules] = useState<RetentionScheduleDetail[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const loadData = useCallback(async (targetPage = 1, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [profile, history] = await Promise.all([
        targetPage === 1 ? getUserProfile(signal) : null,
        getSessionHistory(targetPage, signal),
      ]);
      if (signal?.aborted) return;
      if (profile?.success) setEmail(profile.data.email || null);
      if (!history.success) {
        setError(history.error.message);
        return;
      }
      const result = await getRetentionStatus(history.data.items.map(session => session.id), signal, true);
      if (signal?.aborted) return;
      if (!result.success) {
        setError(result.error.message);
        return;
      }
      setSessions(history.data.items);
      setSchedules(result.data.schedules);
      setPage(history.data.page);
      setTotal(history.data.totalCount);
    } catch {
      if (!signal?.aborted) setError("Jadwal kuis belum bisa dimuat.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadData(1, controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  const upcoming = schedules.filter(schedule => {
    const target = targetOf(schedule);
    return Number.isFinite(target) && (schedule.status === "PENDING" || (schedule.status === "SENT" && target > now));
  }).sort((a, b) => {
    if (a.status !== b.status) return a.status === "SENT" ? -1 : 1;
    return targetOf(a) - targetOf(b);
  })[0];
  const remaining = upcoming ? Math.max(0, Math.floor((targetOf(upcoming) - now) / 60_000)) : 0;
  const label = upcoming?.quizType === "RETENTION_1W" ? "H+7" : "H+30";
  const deadline = upcoming?.status === "SENT" ? upcoming.expiresAt : upcoming?.scheduledAt;

  useEffect(() => {
    if (!upcoming) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 60_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [upcoming]);

  return (
    <VisitorOverview title="Status kuis lanjutan" backHref={ROUTES.profile} backLabel="Kembali ke profil">
      {error || (loading && sessions.length === 0) ? (
        <VisitorOverviewState message={error ?? "Memuat jadwal kuis…"} error={!!error}
          onRetry={error ? () => void loadData(page) : undefined} />
      ) : (
        <div className={cn(styles.stack, styles.enter)}>
          {upcoming && (
            <section className={cn(styles.panel, styles.featured)}>
              <h2>{upcoming.status === "SENT" ? `Kuis ${label} siap dikerjakan` : `Kuis berikutnya · ${label}`}</h2>
              <p className={styles.muted}>
                {upcoming.status === "SENT" ? "Batas waktu" : "Rencana buka"} · {formatVisitorDate(deadline)}, {formatVisitTime(deadline)}
              </p>
              {remaining > 0 ? (
                <dl className={styles.band} aria-label="Waktu tersisa">
                  <div><dt>Hari</dt><dd>{Math.floor(remaining / 1440)}</dd></div>
                  <div><dt>Jam</dt><dd>{Math.floor((remaining % 1440) / 60)}</dd></div>
                  <div><dt>Menit</dt><dd>{remaining % 60}</dd></div>
                </dl>
              ) : upcoming.status === "PENDING" && <p className={cn(styles.muted, "mt-2")}>Menunggu pengiriman.</p>}
              {upcoming.status === "SENT" && upcoming.token && (
                <Link href={ROUTES.retention(encodeURIComponent(upcoming.token))} className={cn(visit.primary, "mt-3")} aria-label={`Buka kuis ${label}`}>
                  Buka kuis <ArrowRight aria-hidden="true" size={16} />
                </Link>
              )}
              {email && (
                <p className={cn(styles.muted, "mt-2")}>
                  Tautan kuis {upcoming.status === "PENDING" ? "akan dikirim" : "dikirim"} ke {email}.
                </p>
              )}
            </section>
          )}
          <HistoryPagination page={page} totalCount={total} pageSize={SESSION_PAGE_SIZE} loading={loading} onPage={loadData} />
          {sessions.length === 0 && <VisitorOverviewState message="Belum ada riwayat kuis lanjutan." />}
          {sessions.map(session => (
            <section className={styles.stack} key={session.id} aria-label={`Kunjungan ${formatVisitorDate(session.visitDate) ?? session.id}`}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-plus-jakarta-sans font-bold">{formatVisitorDate(session.visitDate) ?? "Riwayat kunjungan"}</h2>
                {session.eisScore != null && <Link href={`${ROUTES.score}?session_id=${session.id}`} className={visit.textButton}>Skor EIS {session.eisScore}</Link>}
              </div>
              <div className={styles.columns}>
                {quizPeriods.map(({ type, label: period }) => {
                  const schedule = schedules.find(entry => entry.sessionId === session.id && entry.quizType === type);
                  return <RetentionStatusCard key={type} label={period} title={`Kuis ${period}`}
                    schedule={schedule} detailed showAction={!schedule || schedule.id !== upcoming?.id} />;
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </VisitorOverview>
  );
}
