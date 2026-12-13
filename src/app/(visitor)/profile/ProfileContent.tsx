"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LogOut, UserRound } from "lucide-react";
import { HistoryPagination } from "@/components/ui/HistoryPagination";
import { RetentionStatusCard } from "@/components/visitor/RetentionStatusCard";
import { VisitorConfirmDialog } from "@/components/visitor/VisitorConfirmDialog";
import { VisitorOverview, VisitorOverviewState } from "@/components/visitor/VisitorOverview";
import { APP_NAME } from "@/constants/env";
import { ROUTES } from "@/constants/routes";
import { getAgeCategoryLabel } from "@/lib/age";
import { cn } from "@/lib/cn";
import { formatVisitorDate } from "@/lib/visitor-date";
import { clearVisitorSession } from "@/lib/visitor-session";
import { getEisScore } from "@/services/analytics.service";
import { getUserProfile } from "@/services/auth.service";
import { getRetentionStatus } from "@/services/quiz.service";
import { getSessionHistory, SESSION_PAGE_SIZE } from "@/services/session.service";
import { useToast } from "@/stores/ToastContext";
import type { EisScore } from "@/types/analytics.types";
import type { RetentionStatus } from "@/types/quiz.types";
import type { VisitSession } from "@/types/session.types";
import type { UserProfile } from "@/types/user.types";

import styles from "@/components/visitor/visitor-overview.module.css";
import visit from "@/components/visitor/visit.module.css";

const tabs = [
  { id: "profil", label: "Profil" },
  { id: "riwayat", label: "Riwayat" },
  { id: "retensi", label: "Kuis lanjutan" },
] as const;

export function ProfileContent() {
  const router = useRouter();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("profil");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [sessions, setSessions] = useState<VisitSession[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [retention, setRetention] = useState<RetentionStatus | null>(null);
  const [score, setScore] = useState<EisScore | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showLogout, setShowLogout] = useState(false);

  const loadProfileData = useCallback(async (targetPage = 1, signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [user, history] = await Promise.all([
        targetPage === 1 ? getUserProfile(signal) : null,
        getSessionHistory(targetPage, signal),
      ]);
      if (signal?.aborted) return;
      if (user && !user.success) {
        setError(user.error.message);
        return;
      }
      if (!history.success) {
        setError(history.error.message);
        return;
      }

      setSessions(history.data.items);
      setPage(history.data.page);
      setTotal(history.data.totalCount);
      if (user?.success) {
        const [eis, schedules] = await Promise.all([
          getEisScore(user.data.id),
          getRetentionStatus(history.data.items.map(session => session.id), signal),
        ]);
        if (signal?.aborted) return;
        setProfile(user.data);
        setScore(eis.success && eis.data.finalEisScore != null ? eis.data : null);
        setRetention(schedules.success ? schedules.data : null);
      }
    } catch {
      if (!signal?.aborted) setError("Profil belum bisa dimuat. Silakan coba lagi.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadProfileData(1, controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadProfileData]);

  function logout() {
    clearVisitorSession();
    toast.success("Berhasil keluar.");
    router.replace(ROUTES.welcome);
  }

  const name = profile?.name?.trim();
  const initials = name?.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
  const age = profile?.age;
  const category = typeof age === "number" ? getAgeCategoryLabel(age).replace(/^\S+\s+/u, "") : null;

  return (
    <VisitorOverview title="Profil" backHref={ROUTES.home} backLabel="Kembali ke beranda"
      intro={name && (
        <div className={styles.identification}>
          <span className={styles.avatar} aria-hidden="true">{initials || <UserRound size={20} />}</span>
          <div><strong className="[overflow-wrap:anywhere]">{name}</strong>{category && <p className={styles.muted}>{category}</p>}</div>
        </div>
      )}
    >
      {!profile ? (
        <VisitorOverviewState message={loading ? "Memuat profil…" : error ?? "Profil belum tersedia."} error={!!error}
          onRetry={error ? () => void loadProfileData() : undefined} />
      ) : (
        <>
          <nav className={styles.tabs} aria-label="Bagian profil">
            {tabs.map(({ id, label }) => (
              <button type="button" key={id} aria-pressed={activeTab === id} onClick={() => setActiveTab(id)}>{label}</button>
            ))}
          </nav>
          {activeTab === "profil" && (
            <div className={cn(styles.columns, styles.enter)}>
              <section className={styles.panel}>
                <h2>Informasi pribadi</h2>
                <dl className={styles.rows}>
                  <div><dt>Nama lengkap</dt><dd>{name || "—"}</dd></div>
                  <div><dt>Email</dt><dd>{profile.email || "—"}</dd></div>
                  <div><dt>Usia</dt><dd>{typeof age === "number" ? `${age} tahun` : "—"}</dd></div>
                </dl>
                <div className={styles.actions}>
                  <button type="button" className={cn(visit.secondary, visit.warningAction)} aria-haspopup="dialog" onClick={() => setShowLogout(true)}>
                    <LogOut aria-hidden="true" size={17} /> Keluar akun
                  </button>
                </div>
              </section>
              <section className={cn(styles.panel, styles.featured)}>
                <h2>Perjalanan belajar</h2>
                <dl className={styles.rows}>
                  <div><dt>Total kunjungan</dt><dd>{total}</dd></div>
                  <div><dt>Skor EIS terakhir</dt><dd>{score?.finalEisScore ?? "—"}</dd></div>
                  {score && <div><dt>Predikat terakhir</dt><dd>{score.grade}</dd></div>}
                </dl>
                <div className={styles.actions}>
                  <Link href={ROUTES.score} className={visit.primary}>Lihat rapor belajar <ArrowRight aria-hidden="true" size={16} /></Link>
                </div>
              </section>
            </div>
          )}
          {activeTab === "riwayat" && (
            <section className={cn(styles.stack, styles.enter)} aria-label="Riwayat kunjungan">
              <HistoryPagination page={page} totalCount={total} pageSize={SESSION_PAGE_SIZE} loading={loading} onPage={loadProfileData} />
              {error && <VisitorOverviewState message={error} error onRetry={() => void loadProfileData(page)} />}
              {!error && !sessions.length && <VisitorOverviewState message="Belum ada kunjungan yang tercatat." />}
              {sessions.map((session, index) => {
                const date = formatVisitorDate(session.visitDate);
                const difference = session.preScore != null && session.postScore != null ? session.postScore - session.preScore : null;
                return (
                  <article key={session.id} className={styles.panel}>
                    <h2>Petualangan {APP_NAME} #{total - (page - 1) * SESSION_PAGE_SIZE - index}</h2>
                    {date && <p className={styles.muted}>{date}</p>}
                    <dl className={styles.rows}>
                      <div><dt>Kuis awal</dt><dd>{session.preScore ?? "—"}</dd></div>
                      <div><dt>Kuis akhir</dt><dd>{session.postScore ?? "—"}</dd></div>
                      {difference !== null && <div><dt>Perubahan skor</dt><dd>{difference > 0 ? "+" : ""}{difference} poin</dd></div>}
                      <div><dt>Skor EIS</dt><dd>{session.eisScore ?? "—"}</dd></div>
                    </dl>
                    <div className={styles.actions}>
                      {session.isCompleted ? (
                        <Link href={`${ROUTES.score}?session_id=${session.id}`} className={visit.secondary}>Lihat detail <ArrowRight aria-hidden="true" size={16} /></Link>
                      ) : <Link href={ROUTES.home} className={visit.primary}>Lanjutkan kunjungan</Link>}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
          {activeTab === "retensi" && (
            <section className={cn(styles.stack, styles.enter)} aria-label="Status kuis lanjutan">
              {retention ? (
                <div className={styles.columns}>
                  <RetentionStatusCard label="H+7" title="Kuis H+7" schedule={retention.h7} detailed />
                  <RetentionStatusCard label="H+30" title="Kuis H+30" schedule={retention.h30} detailed />
                </div>
              ) : <VisitorOverviewState message="Jadwal kuis lanjutan belum bisa dimuat." />}
              <Link className={cn(visit.primary, "justify-self-start")} href="/profile/retention-status">
                Lihat semua jadwal <ArrowRight aria-hidden="true" size={16} />
              </Link>
            </section>
          )}
        </>
      )}
      <VisitorConfirmDialog
        isOpen={showLogout} title="Keluar akun?" description="Masuk kembali untuk melihat riwayat dan skor kunjunganmu."
        icon={LogOut} confirmLabel="Keluar" danger onClose={() => setShowLogout(false)} onConfirm={logout}
      />
    </VisitorOverview>
  );
}
