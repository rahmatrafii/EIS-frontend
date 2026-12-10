// src/app/(admin)/admin/analytics/exhibits/page.tsx
"use client";

import { jakartaDay } from "@/lib/jakartaDate";
import { downloadCsv } from "@/lib/adminCsv";
import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { ROUTES } from "@/constants/routes";
import { Spinner } from "@/components/ui/Spinner";
import { getDashboardAnalytics } from "@/services/analytics.service";
import type { DashboardAnalytics } from "@/types/admin.types";

// ==========================================
// TYPES
// ==========================================
interface MediaItem {
  name: string;
  score: number | null;
  sampleSize: number;
  fill: string;
}

interface AgeBreakdown {
  anak: number | null;
  remaja: number | null;
  dewasa: number | null;
}

interface MediaBreakdown {
  audio: number | null;
  video: number | null;
  infographic: number | null;
  interactive: number | null;
}

interface ExhibitRow {
  rank: number;
  id: string;
  name: string;
  emoji: string;
  zone: string;
  totalVisits: number | null;
  visitProgress: number; // percentage of highest visits for visual bar
  avgDuration: string;
  knowledgeGain: string;
  ageBreakdown: AgeBreakdown;
  mediaBreakdown: MediaBreakdown;
}

type Category = "SEMUA" | "CHILD" | "TEEN" | "ADULT";

interface AnalyticsData {
  mediaEffectiveness: MediaItem[];
  exhibits: ExhibitRow[];
}

export default function ExhibitAnalyticsPage() {

  // Hydration state
  const [isMounted, setIsMounted] = useState(false);

  // Filter Input States
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [ageCategory, setAgeCategory] = useState<Category>("SEMUA");

  // Applied Filter States
  const [applied, setApplied] = useState<{ category: Category; from: string; to: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const dashboardRequest = useRef<AbortController | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // API Data and Exhibit Metadata states
  const [apiData, setApiData] = useState<DashboardAnalytics | null>(null);

  // Table Expanded Rows (stored by ID)
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsMounted(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const loadData = useCallback(async (category: Category, from: string, to: string) => {
    dashboardRequest.current?.abort();
    const controller = new AbortController();
    dashboardRequest.current = controller;
    setIsLoading(true);
    setLoadError(null);
    const response = await getDashboardAnalytics({
      date_from: from || undefined,
      date_to: to || undefined,
      age_category: category === "SEMUA" ? undefined : category,
    }, controller.signal);
    if (controller.signal.aborted) return;
    if (response.success) {
      setApiData(response.data);
      setApplied({ category, from, to });
    } else {
      setLoadError(response.error.message);
    }
    setIsLoading(false);
  }, []);

  // Load metadata and initial data
  useEffect(() => {
    const now = new Date();
    const initialFrom = jakartaDay(now, 29);
    const initialTo = jakartaDay(now);

    const timer = window.setTimeout(() => {
      setDateFrom(initialFrom);
      setDateTo(initialTo);
      void loadData("SEMUA", initialFrom, initialTo);
    }, 0);
    return () => {
      window.clearTimeout(timer);
      dashboardRequest.current?.abort();
    };
  }, [loadData]);

  // Toggle row details
  const toggleRow = (id: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Terapkan Filter Handler
  const handleApplyFilters = () => {
    loadData(ageCategory, dateFrom, dateTo);
  };

  // Reset Filters Handler
  const handleResetFilters = () => {
    const now = new Date();
    const initialFrom = jakartaDay(now, 29);
    const initialTo = jakartaDay(now);

    setDateFrom(initialFrom);
    setDateTo(initialTo);
    setAgeCategory("SEMUA");
    loadData("SEMUA", initialFrom, initialTo);
  };

  // Get Exhibit Emoji Helper
  const getExhibitEmoji = (name: string): string => {
    const lower = name.toLowerCase();
    if (lower.includes("tiger") || lower.includes("harimau")) return "🐅";
    if (lower.includes("elephant") || lower.includes("gajah")) return "🐘";
    if (lower.includes("lion") || lower.includes("singa")) return "🦁";
    if (lower.includes("giraffe") || lower.includes("jerapah")) return "🦒";
    if (lower.includes("orangutan")) return "🦧";
    if (lower.includes("bird") || lower.includes("burung") || lower.includes("aviary")) return "🦜";
    if (lower.includes("snake") || lower.includes("ular") || lower.includes("reptil")) return "🐍";
    if (lower.includes("crocodile") || lower.includes("buaya")) return "🐊";
    if (lower.includes("komodo")) return "🦎";
    return "🐯";
  };

  // Format seconds to string helper
  const formatDuration = (seconds: number): string => {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m}m ${s}s`;
  };

  // Map backend media effectiveness to chart format
  const mediaEffectiveness = apiData?.media_effectiveness?.map((item) => {
    let name = "Audio";
    let fill = "#f97316";
    if (item.media_type === "VIDEO") {
      name = "Video";
      fill = "#3b82f6";
    } else if (item.media_type === "IMAGE_INFOGRAPHIC") {
      name = "Infographic";
      fill = "#a855f7";
    } else if (item.media_type === "INTERACTIVE_LAB") {
      name = "Interactive";
      fill = "#22c55e";
    }
    return {
      name,
      score: item.avg_knowledge_gain,
      sampleSize: item.sample_size,
      fill,
    };
  }) || [];

  // Map backend top exhibits to exhibit rows
  const formattedExhibits: ExhibitRow[] = (apiData?.top_exhibits || []).map((ex, idx) => {
    const name = ex.exhibit_name;
    const durationSec = ex.avg_duration;
    const visits = ex.total_visits ?? null;
    const { anak = null, remaja = null, dewasa = null } = ex.age_breakdown ?? {};
    const { audio = null, video = null, infographic = null, interactive = null } = ex.media_breakdown ?? {};
    const knowledgeGain = typeof ex.avg_knowledge_gain === "number" ? `${ex.avg_knowledge_gain} poin` : "—";

    return {
      rank: idx + 1,
      id: String(ex.exhibit_id),
      name,
      emoji: getExhibitEmoji(name),
      zone: ex.zone_name ?? "—",
      totalVisits: visits,
      visitProgress: 100,
      avgDuration: durationSec == null ? "—" : formatDuration(durationSec),
      knowledgeGain,
      ageBreakdown: { anak, remaja, dewasa },
      mediaBreakdown: { audio, video, infographic, interactive }
    };
  });

  // Calculate visit progress relative to maximum visits
  const maxVisits = Math.max(1, ...formattedExhibits.map((ex: { totalVisits: number | null }) => ex.totalVisits ?? 0));
  formattedExhibits.forEach((ex: { visitProgress: number; totalVisits: number | null }) => {
    ex.visitProgress = Math.round(((ex.totalVisits ?? 0) / maxVisits) * 100);
  });

  const currentData: AnalyticsData = {
    mediaEffectiveness,
    exhibits: formattedExhibits
  };

  // Export CSV Handler
  const handleExportCSV = () => {
    if (!applied || isLoading || loadError) return;
    downloadCsv(`exhibit_analytics_${applied.category.toLowerCase()}.csv`, [
      ["Rank", "Exhibit", "Zone", "Interactions", "Avg Interaction Duration", "Knowledge Gain"],
      ...currentData.exhibits.map(ex => [`#${ex.rank}`, ex.name, ex.zone, ex.totalVisits, ex.avgDuration, ex.knowledgeGain]),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumbs & Header */}
      <div className="flex flex-col gap-1">
        <div
          className="flex items-center gap-2 font-label-sm text-label-sm"
          style={{ color: "var(--color-on-surface-variant)" }}
        >
          <span className="hover:text-primary transition-colors cursor-pointer select-none">
            Analytics
          </span>
          <span className="material-symbols-outlined text-outline/50 select-none" style={{ fontSize: "14px" }}>
            chevron_right
          </span>
          <span className="font-bold select-none" style={{ color: "var(--color-primary)" }}>
            Kandang
          </span>
        </div>
        <h2
          className="font-headline-lg text-headline-lg font-bold tracking-tight"
          style={{ color: "var(--color-on-surface)" }}
        >
          Exhibit Performance Analytics
        </h2>
        <p
          className="font-body-sm text-body-sm text-outline/80 mt-1"
        >
          Menganalisis keterlibatan pengunjung, efektivitas media edukasi, dan durasi kunjungan rata-rata di setiap kandang.
        </p>
      </div>

      {/* Tab Switcher */}
      <div className="flex border-b border-outline-variant/20 gap-6">
        <Link
          href={ROUTES.admin.analyticsExhibits}
          className="pb-3 text-label-md font-bold transition-all relative border-b-2 text-primary border-primary"
        >
          Analitik Kandang
        </Link>
        <Link
          href={ROUTES.admin.analyticsVisitors}
          className="pb-3 text-label-md font-bold transition-all relative border-b-2 border-transparent text-on-surface-variant hover:text-primary"
        >
          Analitik Pengunjung
        </Link>
      </div>

      {/* Filter Card */}
      <div
        className="rounded-2xl p-6 flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center"
        style={{
          backgroundColor: "var(--color-surface-container-lowest)",
          boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.02)",
          border: "1px solid rgba(189,201,193,0.35)",
        }}
      >
        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-6">
          {/* Date Range Picker */}
          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              className="font-label-sm text-label-sm uppercase font-semibold text-[11px]"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              Rentang Tanggal
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="rounded-xl font-body-sm text-body-sm px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-primary/10 border border-outline-variant/30 transition-all"
                style={{
                  backgroundColor: "var(--color-surface-container-lowest)",
                  color: "var(--color-on-surface)",
                }}
              />
              <span className="text-outline/50">-</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="rounded-xl font-body-sm text-body-sm px-3.5 py-2 focus:outline-none focus:ring-2 focus:ring-primary/10 border border-outline-variant/30 transition-all"
                style={{
                  backgroundColor: "var(--color-surface-container-lowest)",
                  color: "var(--color-on-surface)",
                }}
              />
            </div>
          </div>

          {/* Age Category Selector */}
          <div className="flex min-w-0 flex-col gap-1.5">
            <label
              className="font-label-sm text-label-sm uppercase font-semibold text-[11px]"
              style={{ color: "var(--color-on-surface-variant)" }}
            >
              Kategori Usia
            </label>
            <div
              className="flex flex-wrap rounded-xl p-1"
              style={{
                backgroundColor: "var(--color-surface-container-low)",
                border: "1px solid rgba(189,201,193,0.25)",
              }}
            >
              {(
                [
                  { key: "SEMUA", label: "Semua" },
                  { key: "CHILD", label: "Anak" },
                  { key: "TEEN", label: "Remaja" },
                  { key: "ADULT", label: "Dewasa" },
                ] as const
              ).map((tab) => {
                const isActive = ageCategory === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setAgeCategory(tab.key)}
                    className="rounded-lg px-3 py-1.5 font-label-md text-label-md font-semibold transition-all cursor-pointer sm:px-4"
                    style={{
                      backgroundColor: isActive
                        ? "var(--color-surface-container-lowest)"
                        : "transparent",
                      color: isActive
                        ? "var(--color-primary)"
                        : "var(--color-on-surface-variant)",
                      boxShadow: isActive ? "0px 2px 6px rgba(0,0,0,0.04)" : "none",
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Filter Actions */}
        <div className="flex w-full flex-wrap items-center justify-end gap-3 self-end lg:w-auto">
          <button
            onClick={handleResetFilters}
            className="px-4 py-2 font-label-md text-label-md rounded-xl hover:bg-surface-container-low active:scale-95 transition-all cursor-pointer font-semibold text-on-surface-variant border border-transparent"
          >
            Reset
          </button>
          <button
            onClick={handleApplyFilters}
            disabled={isLoading}
            className="px-5 py-2.5 bg-primary text-on-primary font-label-md text-label-md rounded-xl hover:opacity-90 shadow-sm active:scale-95 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-60 font-semibold"
            style={{
              backgroundColor: "var(--color-primary)",
              color: "var(--color-on-primary)",
            }}
          >
            <span className="material-symbols-outlined text-[18px] select-none">
              filter_list
            </span>
            Terapkan Filter
          </button>
        </div>
      </div>

      {loadError && (
        <div role="alert" className="rounded-xl border border-error/30 p-4">
          <p>Filter gagal dimuat. {loadError}</p>
          {applied && <p>Menampilkan hasil sebelumnya untuk {applied.category}, {applied.from || "awal"} sampai {applied.to || "akhir"}.</p>}
          <button className="mt-2 font-semibold text-primary" type="button" onClick={handleApplyFilters}>Coba lagi</button>
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
          <Spinner className="h-12 w-12 text-primary" />
          <p
            className="font-label-md text-label-md"
            style={{ color: "var(--color-on-surface-variant)" }}
          >
            Memuat analitik...
          </p>
        </div>
      ) : (
        /* Bento Grid Layout */
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          {/* Left Column - Media Effectiveness Card */}
          <div className="xl:col-span-1">
            <div
              className="rounded-2xl p-6 flex flex-col"
              style={{
                backgroundColor: "var(--color-surface-container-lowest)",
                boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.02)",
                border: "1px solid rgba(189,201,193,0.35)",
              }}
            >
              <div className="flex justify-between items-center mb-2">
                <h3
                  className="font-headline-sm text-headline-sm"
                  style={{ color: "var(--color-on-surface)" }}
                >
                  Media Effectiveness
                </h3>
              </div>
              <p
                className="font-body-sm text-body-sm mb-6 text-outline/80"
              >
                Rata-rata kenaikan skor pada sesi yang membuka masing-masing media.
              </p>

              {/* Recharts BarChart container */}
              {!currentData.mediaEffectiveness.some(item => item.score != null) ? (
                <div className="border-2 border-dashed border-outline-variant/40 rounded-2xl flex flex-col items-center justify-center text-center p-6 bg-surface-container-low/20 min-h-[260px] my-auto">
                  <span className="material-symbols-outlined text-4xl text-outline mb-2 select-none">
                    bar_chart
                  </span>
                  <p className="font-body-md text-body-md text-on-surface-variant font-medium">
                    Belum ada skor untuk media
                  </p>
                  <p className="font-body-sm text-body-sm text-outline mt-1 max-w-xs mx-auto">
                    Rata-rata dihitung dari sesi dengan skor EIS yang menggunakan media tersebut.
                  </p>
                </div>
              ) : (
                <>
                  <div className="h-64 w-full relative">
                    {isMounted ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={currentData.mediaEffectiveness}
                          layout="vertical"
                          margin={{ top: 5, right: 35, left: 10, bottom: 5 }}
                        >
                          <CartesianGrid
                            strokeDasharray="4 4"
                            horizontal={false}
                            stroke="rgba(189,201,193,0.25)"
                          />
                          <XAxis type="number" domain={[0, 100]} hide />
                          <YAxis
                            dataKey="name"
                            type="category"
                            axisLine={false}
                            tickLine={false}
                            tick={{
                              fill: "var(--color-on-surface-variant)",
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                            width={85}
                          />
                          <Tooltip
                            cursor={{ fill: "var(--color-surface-container-low)", opacity: 0.4 }}
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                const payloadData = payload[0].payload;
                                return (
                                  <div
                                    className="p-3 border border-outline-variant/30 shadow-[0_8px_30px_rgba(0,0,0,0.06)] rounded-xl text-sm bg-surface-container-lowest"
                                    style={{ fontFamily: "var(--font-work-sans), sans-serif" }}
                                  >
                                    <p className="font-semibold text-on-surface">
                                      {payloadData.name}
                                    </p>
                                    <p className="font-bold mt-1 text-primary">
                                      Peningkatan skor: {payload[0].value} poin
                                    </p>
                                    <p>{payloadData.sampleSize} sesi dengan skor</p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                          <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={20}>
                            {currentData.mediaEffectiveness.map((entry, index: number) => (
                              <Cell key={`cell-${index}`} fill={entry.fill} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="h-full w-full bg-surface-container animate-pulse rounded-xl" />
                    )}
                  </div>

                  {/* Legend Badges */}
                  <div className="flex flex-wrap gap-2 mt-6">
                    {currentData.mediaEffectiveness.map((medium) => {
                      let bgClass = "bg-orange-50 text-orange-700 border-orange-200/30";
                      let dotBg = "bg-orange-500";
                      if (medium.name === "Video") {
                        bgClass = "bg-blue-50 text-blue-700 border-blue-200/30";
                        dotBg = "bg-blue-500";
                      } else if (medium.name === "Infographic") {
                        bgClass = "bg-purple-50 text-purple-700 border-purple-200/30";
                        dotBg = "bg-purple-500";
                      } else if (medium.name === "Interactive") {
                        bgClass = "bg-green-50 text-green-700 border-green-200/30";
                        dotBg = "bg-green-500";
                      }

                      return (
                        <span
                          key={medium.name}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label-sm text-label-sm border font-semibold ${bgClass}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${dotBg}`} />
                          {medium.name} · {medium.score == null ? "Belum ada skor" : `${medium.score} poin, ${medium.sampleSize} sesi`}
                        </span>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Right Column - Table Card */}
          <div className="xl:col-span-2">
            <div
              className="rounded-2xl p-6 flex flex-col"
              style={{
                backgroundColor: "var(--color-surface-container-lowest)",
                boxShadow: "0px 4px 20px rgba(0, 0, 0, 0.02)",
                border: "1px solid rgba(189,201,193,0.35)",
              }}
            >
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6">
                <div>
                  <h3
                    className="font-headline-sm text-headline-sm"
                    style={{ color: "var(--color-on-surface)" }}
                  >
                    Exhibit Engagement Ranking
                  </h3>
                  <p
                    className="font-body-sm text-body-sm mt-1 text-outline/80"
                  >
                    Peringkat berdasarkan rata-rata durasi interaksi. Persentase volume dibandingkan dengan baris tertinggi.
                  </p>
                </div>
                <button
                  onClick={handleExportCSV}
                  disabled={!applied || !!loadError || isLoading}
                  className="flex items-center gap-1.5 text-primary font-label-md text-label-md hover:bg-primary/5 active:scale-95 px-4 py-2 rounded-xl border border-outline-variant/30 transition-all cursor-pointer font-semibold shadow-sm shrink-0 self-end sm:self-auto"
                  style={{ color: "var(--color-primary)" }}
                >
                  <span className="material-symbols-outlined text-[18px] select-none">
                    download
                  </span>
                  Ekspor
                </button>
              </div>

              {/* Table */}
              <div className="max-w-full overflow-x-auto" tabIndex={0} role="region" aria-label="Tabel analitik kandang">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr
                      className="font-label-sm text-label-sm uppercase tracking-wider"
                      style={{
                        backgroundColor: "var(--color-surface-container-low)",
                        color: "var(--color-on-surface-variant)",
                      }}
                    >
                      <th className="py-3 px-2 w-12 text-center" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Rank</th>
                      <th className="py-3 px-4" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Kandang</th>
                      <th className="py-3 px-4 w-1/4" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Total Interaksi</th>
                      <th className="py-3 px-4" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Durasi per Interaksi</th>
                      <th className="py-3 px-4" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Knowledge Gain</th>
                      <th className="py-3 px-4 text-center" style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}>Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="font-body-sm text-body-sm">
                    {currentData.exhibits.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4">
                          <div className="border-2 border-dashed border-outline-variant/50 rounded-2xl flex flex-col items-center justify-center text-center p-6 bg-surface-container-low/20">
                            <span className="material-symbols-outlined text-4xl text-outline mb-2 select-none">
                              monitoring
                            </span>
                            <p className="font-body-md text-body-md text-on-surface-variant font-medium">
                              Belum Ada Data Kunjungan
                            </p>
                            <p className="font-body-sm text-body-sm text-outline mt-1 max-w-sm mx-auto">
                              Statistik performa kandang akan muncul setelah pengunjung melakukan pemindaian QR Code.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      currentData.exhibits.map((ex) => {
                        const isExpanded = !!expandedRows[ex.id];
                        return (
                          <Fragment key={ex.id}>
                            {/* Main Row */}
                            <tr
                              onClick={() => toggleRow(ex.id)}
                              className="hover:bg-surface-container-low/30 transition-colors cursor-pointer group"
                              style={{ borderBottom: "1px solid rgba(189,201,193,0.15)" }}
                            >
                              <td className="py-4 px-2 text-center font-bold text-base">
                                {ex.rank === 1 && (
                                  <span className="text-amber-500 font-extrabold">#1</span>
                                )}
                                {ex.rank === 2 && (
                                  <span className="text-slate-400 font-extrabold">#2</span>
                                )}
                                {ex.rank === 3 && (
                                  <span className="text-amber-700 font-extrabold">#3</span>
                                )}
                                {ex.rank > 3 && (
                                  <span className="text-outline/70 font-semibold">#{ex.rank}</span>
                                )}
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex items-center gap-3">
                                  <div
                                    className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-sm border shrink-0"
                                    style={{
                                      backgroundColor: "var(--color-surface)",
                                      borderColor: "var(--color-outline-variant)",
                                    }}
                                  >
                                    {ex.emoji}
                                  </div>
                                  <div>
                                    <p
                                      className="font-label-md text-label-md font-bold"
                                      style={{ color: "var(--color-on-surface)" }}
                                    >
                                      {ex.name}
                                    </p>
                                    <span
                                      className="text-[12px] text-outline/80"
                                    >
                                      {ex.zone}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                <div className="flex flex-col gap-1 w-full">
                                  <div className="flex justify-between text-[11px] font-bold">
                                    <span>{ex.totalVisits?.toLocaleString("id-ID") ?? "—"}</span>
                                    <span style={{ color: "var(--color-on-surface-variant)" }}>
                                      {ex.totalVisits == null ? "—" : `${ex.visitProgress}%`}
                                    </span>
                                  </div>
                                  <div
                                    className="w-full h-1.5 rounded-full overflow-hidden"
                                    style={{ backgroundColor: "var(--color-surface-container-high)" }}
                                  >
                                    <div
                                      className="h-full rounded-full transition-all duration-1000"
                                      style={{
                                        width: `${ex.visitProgress}%`,
                                        backgroundColor: "var(--color-primary)",
                                      }}
                                    />
                                  </div>
                                </div>
                              </td>
                              <td
                                className="py-4 px-4 font-semibold"
                                style={{ color: "var(--color-on-surface-variant)" }}
                              >
                                {ex.avgDuration}
                              </td>
                              <td className="py-4 px-4">
                                <span
                                  className="inline-flex items-center px-3 py-1 font-label-sm text-label-sm font-semibold"
                                >
                                  {ex.knowledgeGain}
                                </span>
                              </td>
                              <td className="py-4 px-4 text-center">
                                <button
                                  className="text-primary hover:bg-primary/5 px-2.5 py-1.5 rounded-xl transition-all inline-flex items-center gap-0.5 font-label-sm cursor-pointer font-bold border border-transparent hover:border-primary/10"
                                  style={{ color: "var(--color-primary)" }}
                                >
                                  Detail
                                  <span
                                    className="material-symbols-outlined text-[16px] transition-transform duration-300 select-none"
                                    style={{
                                      transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                                    }}
                                  >
                                    expand_more
                                  </span>
                                </button>
                              </td>
                            </tr>

                            {/* Expanded Details Row */}
                            {isExpanded && (
                              <tr
                                style={{
                                  backgroundColor: "var(--color-surface-container-low)",
                                }}
                              >
                                <td className="p-0" colSpan={6}>
                                  <div
                                    className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-l-4 border-primary ml-10 my-4 bg-surface-container-lowest rounded-r-xl border shadow-[0_4px_20px_rgba(0,0,0,0.015)]"
                                    style={{
                                      borderColor: "rgba(189,201,193,0.25)",
                                    }}
                                  >
                                    {/* Age breakdown stats */}
                                    <div className="space-y-3.5">
                                      <h4
                                        className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline/90"
                                      >
                                        Distribusi Kategori Usia Pengunjung
                                      </h4>
                                      <div className="space-y-3">
                                        {/* Anak */}
                                        <div>
                                          <div className="flex justify-between text-xs mb-1 font-semibold">
                                            <span>Anak-anak</span>
                                            <span className="font-bold text-primary">{ex.ageBreakdown.anak == null ? "—" : `${ex.ageBreakdown.anak}%`}</span>
                                          </div>
                                          <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                                            <div
                                              className="bg-primary h-full rounded-full"
                                              style={{ width: `${ex.ageBreakdown.anak ?? 0}%` }}
                                            />
                                          </div>
                                        </div>
                                        {/* Remaja */}
                                        <div>
                                          <div className="flex justify-between text-xs mb-1 font-semibold">
                                            <span>Remaja</span>
                                            <span className="font-bold text-primary">{ex.ageBreakdown.remaja == null ? "—" : `${ex.ageBreakdown.remaja}%`}</span>
                                          </div>
                                          <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                                            <div
                                              className="bg-primary h-full rounded-full"
                                              style={{ width: `${ex.ageBreakdown.remaja ?? 0}%` }}
                                            />
                                          </div>
                                        </div>
                                        {/* Dewasa */}
                                        <div>
                                          <div className="flex justify-between text-xs mb-1 font-semibold">
                                            <span>Dewasa</span>
                                            <span className="font-bold text-primary">{ex.ageBreakdown.dewasa == null ? "—" : `${ex.ageBreakdown.dewasa}%`}</span>
                                          </div>
                                          <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden">
                                            <div
                                              className="bg-primary h-full rounded-full"
                                              style={{ width: `${ex.ageBreakdown.dewasa ?? 0}%` }}
                                            />
                                          </div>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Media clicks stats */}
                                    <div className="space-y-3.5">
                                      <h4
                                        className="font-label-sm text-label-sm font-semibold uppercase tracking-wider text-outline/90"
                                      >
                                        Keterlibatan Jenis Media Edukasi
                                      </h4>
                                      <div className="grid grid-cols-2 gap-3">
                                        <div
                                          className="p-3.5 rounded-xl border text-center transition-all hover:shadow-sm"
                                          style={{
                                            backgroundColor: "var(--color-surface-container-lowest)",
                                            borderColor: "var(--color-outline-variant)/30",
                                          }}
                                        >
                                          <p className="text-xs font-semibold text-outline/80">
                                            Audio Guide
                                          </p>
                                          <p className="text-lg font-bold text-orange-600 mt-0.5">
                                            {ex.mediaBreakdown.audio == null ? "—" : `${ex.mediaBreakdown.audio}%`}
                                          </p>
                                        </div>
                                        <div
                                          className="p-3.5 rounded-xl border text-center transition-all hover:shadow-sm"
                                          style={{
                                            backgroundColor: "var(--color-surface-container-lowest)",
                                            borderColor: "var(--color-outline-variant)/30",
                                          }}
                                        >
                                          <p className="text-xs font-semibold text-outline/80">
                                            Video Interaktif
                                          </p>
                                          <p className="text-lg font-bold text-blue-600 mt-0.5">
                                            {ex.mediaBreakdown.video == null ? "—" : `${ex.mediaBreakdown.video}%`}
                                          </p>
                                        </div>
                                        <div
                                          className="p-3.5 rounded-xl border text-center transition-all hover:shadow-sm"
                                          style={{
                                            backgroundColor: "var(--color-surface-container-lowest)",
                                            borderColor: "var(--color-outline-variant)/30",
                                          }}
                                        >
                                          <p className="text-xs font-semibold text-outline/80">
                                            Infografis Visual
                                          </p>
                                          <p className="text-lg font-bold text-purple-600 mt-0.5">
                                            {ex.mediaBreakdown.infographic == null ? "—" : `${ex.mediaBreakdown.infographic}%`}
                                          </p>
                                        </div>
                                        <div
                                          className="p-3.5 rounded-xl border text-center transition-all hover:shadow-sm"
                                          style={{
                                            backgroundColor: "var(--color-surface-container-lowest)",
                                            borderColor: "var(--color-outline-variant)/30",
                                          }}
                                        >
                                          <p className="text-xs font-semibold text-outline/80">
                                            Interactive Lab
                                          </p>
                                          <p className="text-lg font-bold text-green-600 mt-0.5">
                                            {ex.mediaBreakdown.interactive == null ? "—" : `${ex.mediaBreakdown.interactive}%`}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
