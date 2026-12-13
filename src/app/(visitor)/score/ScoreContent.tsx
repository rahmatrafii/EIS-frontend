"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Award, ChevronDown } from "lucide-react";
import { VisitorOverview, VisitorOverviewState } from "@/components/visitor/VisitorOverview";
import { VisitScoreComparison } from "@/components/visitor/VisitScoreComparison";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { formatInteractionDuration } from "@/lib/exhibit-time";
import { getEisScore, getSessionAnalytics } from "@/services/analytics.service";
import { getUserProfile } from "@/services/auth.service";
import type { EisScore, SessionAnalytics } from "@/types/analytics.types";

import styles from "@/components/visitor/visitor-overview.module.css";
import visit from "@/components/visitor/visit.module.css";

export function ScoreContent() {
  const sessionId = useSearchParams().get("session_id");
  return <ScoreDetails key={sessionId ?? "profile"} sessionId={sessionId} />;
}

const scoreValue = (value: number | null) => value === null ? "Belum dikerjakan" : `${value} / 100`;

function ScoreDetails({ sessionId }: { sessionId: string | null }) {
  const [score, setScore] = useState<EisScore | null>(null);
  const [analytics, setAnalytics] = useState<SessionAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      if (sessionId !== null) {
        if (!/^\d+$/.test(sessionId) || !Number.isSafeInteger(Number(sessionId)) || Number(sessionId) < 1) {
          setError("ID kunjungan tidak valid.");
          return;
        }
        const result = await getSessionAnalytics(sessionId, signal);
        if (signal?.aborted) return;
        if (result.success) {
          setAnalytics(result.data);
          setScore(result.data.eisScore);
        } else setError(result.error.message);
        return;
      }
      const profile = await getUserProfile(signal);
      if (signal?.aborted) return;
      if (!profile.success) {
        setError(profile.error.message);
        return;
      }
      const result = await getEisScore(profile.data.id);
      if (signal?.aborted) return;
      if (result.success) {
        setScore(result.data.finalEisScore === null ? null : result.data);
      } else setError(result.error.message);
    } catch {
      if (!signal?.aborted) setError("Skor EIS belum bisa dimuat. Silakan coba lagi.");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => void loadData(controller.signal), 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  const backHref = sessionId ? `${ROUTES.visitResult}?session_id=${sessionId}` : ROUTES.profile;
  const backLabel = sessionId ? "Kembali ke hasil kunjungan" : "Kembali ke profil";
  const preview = analytics?.eisPreview;
  const retentionPending = score?.retention1wScore == null && score?.retention1mScore == null;
  const components = score ? [
    { title: "Pengetahuan", weight: "40%", value: scoreValue(score.knowledgeGainScore), body:
      <VisitScoreComparison before={analytics ? analytics.preTestScore : score.preZooScore} after={analytics ? analytics.postTestScore : score.postZooScore} /> },
    { title: "Keterlibatan", weight: "35%", value: scoreValue(score.engagementScore), body:
      <dl className={styles.rows}>
        <div><dt>Waktu di kandang</dt><dd>{formatInteractionDuration(score.totalDurationSeconds)}</dd></div>
        <div><dt>Kunjungan kandang</dt><dd>{score.totalExhibitsVisited}</dd></div>
      </dl> },
    { title: "Kuis lanjutan", weight: "25%", value: retentionPending ? "Belum dikerjakan" : scoreValue(score.retentionScore), body:
      <dl className={styles.rows}>
        <div><dt>Kuis H+7</dt><dd>{scoreValue(score.retention1wScore)}</dd></div>
        <div><dt>Kuis H+30</dt><dd>{scoreValue(score.retention1mScore)}</dd></div>
      </dl> },
  ] : [];

  return (
    <VisitorOverview title="Skor EIS" backHref={backHref} backLabel={backLabel}
      intro={<p className={styles.muted}>Educational Impact Score</p>}>
      {loading || error || (!score && !preview) ? (
        <VisitorOverviewState
          message={loading ? "Memuat skor…" : error ?? "Skor EIS belum tersedia."}
          error={!!error}
          onRetry={error ? () => void loadData() : undefined}
        />
      ) : (
        <div className={cn(styles.stack, styles.enter)}>
          <section className={cn(styles.panel, styles.featured)} aria-labelledby="eis-heading">
            <h2 id="eis-heading">{preview && retentionPending ? "Skor sementara" : "Rapor belajar"}</h2>
            <p className={styles.valueLabel}>
              <strong className={styles.leadScore}>{score?.finalEisScore ?? preview?.score}</strong> / 100
            </p>
            <p className={styles.identification}>
              <Award aria-hidden="true" size={19} /> Predikat {score?.grade ?? preview?.grade}
              {score?.badge && <strong>{score.badge}</strong>}
            </p>
          </section>

          {score && (
            <section className={styles.stack} aria-label="Rincian skor">
              {components.map(({ title, weight, value, body }) => (
                <details key={title} className={cn(styles.panel, styles.detail)}>
                  <summary>
                    <span>{title} <small className={styles.muted}>· {weight}</small></span>
                    <span className={styles.detailMeta}>{value}<ChevronDown size={17} aria-hidden="true" /></span>
                  </summary>
                  <div className={styles.detailBody}>{body}</div>
                </details>
              ))}
              <details className={cn(styles.panel, styles.detail)}>
                <summary>Cara skor dihitung <ChevronDown size={17} aria-hidden="true" /></summary>
                <div className={styles.detailBody}>
                  <p className={styles.muted}>({score.knowledgeGainScore} × 40%) + ({score.engagementScore} × 35%) + ({score.retentionScore} × 25%)</p>
                </div>
              </details>
            </section>
          )}
          <Link href={ROUTES.home} className={cn(visit.primary, "justify-self-start")}>Kembali ke beranda</Link>
        </div>
      )}
    </VisitorOverview>
  );
}
