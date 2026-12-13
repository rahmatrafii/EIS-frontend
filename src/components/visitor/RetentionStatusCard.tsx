// src/components/visitor/RetentionStatusCard.tsx
import { cn } from "@/lib/cn";
import Link from "next/link";
import { ROUTES } from "@/constants/routes";
import { ArrowRight } from "lucide-react";
import { formatVisitorDate } from "@/lib/visitor-date";
import { formatVisitTime } from "@/lib/exhibit-time";
import styles from "./visit.module.css";
import overview from "./visitor-overview.module.css";

import type { RetentionScheduleDetail } from "@/types/quiz.types";

interface RetentionStatusCardProps {
  label: string;
  title: string;
  schedule?: RetentionScheduleDetail | null;
  detailed?: boolean;
  showAction?: boolean;
}

export function RetentionStatusCard({ label, title, schedule, detailed = false, showAction = true }: RetentionStatusCardProps) {
  const status = schedule?.status ?? "UNSCHEDULED";
  const token = schedule?.token;
  const date = schedule?.scheduledAt && new Date(schedule.scheduledAt);
  // Map status values to UI presentation
  const config = {
    PENDING: {
      uiLabel: "Menunggu",
      iconName: "hourglass_empty",
      badgeClass: "bg-[#f8edce] text-[#68501c]",
    },
    UNSCHEDULED: {
      uiLabel: "Belum ada jadwal",
      iconName: "event_busy",
      badgeClass: "bg-[#eeeade] text-[var(--visit-muted)]",
    },
    SENT: {
      uiLabel: "Siap dikerjakan",
      iconName: "play_circle",
      badgeClass: "bg-[var(--visit-green-soft)] text-[var(--visit-green)]",
    },
    COMPLETED: {
      uiLabel: "Selesai",
      iconName: "check_circle",
      badgeClass: "bg-[var(--visit-green-soft)] text-[var(--visit-green)]",
    },
    EXPIRED: {
      uiLabel: "Kedaluwarsa",
      iconName: "cancel",
      badgeClass: "bg-[#f9e5df] text-[#a02824]",
    },
  }[status];

  if (!config) return null;

  const isClickable = status === "SENT" && !!token;
  if (detailed) {
    const time = status === "COMPLETED" ? schedule?.completedAt
      : status === "SENT" || status === "EXPIRED" ? schedule?.expiresAt : schedule?.scheduledAt;
    const timeLabel = status === "COMPLETED" ? "Dikerjakan" : status === "PENDING" ? "Rencana buka" : "Batas waktu";
    const formattedDate = formatVisitorDate(time);

    return (
      <article className={overview.panel}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3>{title}</h3>
          <span className={cn("rounded-full px-2 py-1 text-xs font-semibold", config.badgeClass)}>
            {status === "SENT" && !token ? "Terkirim" : config.uiLabel}
          </span>
        </div>
        {formattedDate && <p className={cn(overview.muted, "mt-2")}>{timeLabel} · {formattedDate}, {formatVisitTime(time)}</p>}
        {status === "COMPLETED" && (
          <p className={cn(overview.muted, "mt-2")}>Skor {schedule?.score == null ? "belum tersedia" : `${schedule.score} / 100`}</p>
        )}
        {showAction && isClickable && token ? (
          <Link className={cn(styles.primary, "mt-3 inline-flex")} href={ROUTES.retention(encodeURIComponent(token))}
            aria-label={`Buka kuis ${label}`}>
            Buka kuis <ArrowRight aria-hidden="true" size={16} />
          </Link>
        ) : status === "SENT" && !token && <p className={cn(overview.muted, "mt-2")}>Periksa tautan di email.</p>}
      </article>
    );
  }
  const cardContent = (
    <>
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className={cn(styles.retentionTitle, "text-sm font-semibold")}>{title}</span>
        <span className={styles.muted}>{label}</span>
        {date && !Number.isNaN(date.getTime()) && (
          <time dateTime={date.toISOString()} className={styles.muted}>
            {date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" })}
          </time>
        )}
      </div>
      <span className={cn("flex items-center gap-1 rounded-full px-2 py-1 font-plus-jakarta-sans text-xs font-semibold", config.badgeClass)}>
        <span aria-hidden="true" className="material-symbols-outlined text-[11px] font-bold">
          {config.iconName}
        </span>
        <span>{config.uiLabel}</span>
      </span>
    </>
  );

  if (isClickable && token) {
    return (
      <Link href={ROUTES.retention(token)} className={styles.retentionCard}>
        {cardContent}
      </Link>
    );
  }

  return (
    <div className={styles.retentionCard}>
      {cardContent}
    </div>
  );
}

