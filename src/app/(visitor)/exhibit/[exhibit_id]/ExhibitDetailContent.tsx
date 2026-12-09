"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowLeft, MapPin, User, Clock, Timer, Check, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { PageLoader } from "@/components/ui/PageLoader";

import { getUserProfile } from "@/services/auth.service";
import { checkoutExhibit } from "@/services/track.service";
import { useToast } from "@/stores/ToastContext";
import { ROUTES } from "@/constants/routes";
import { PageTransition } from "@/components/layout/PageTransition";
import { MediaGrid } from "@/components/visitor/MediaGrid";
import { AudioPlayerModal } from "@/components/visitor/AudioPlayerModal";
import { VideoPlayerModal } from "@/components/visitor/VideoPlayerModal";
import { InfographicModal } from "@/components/visitor/InfographicModal";
import { LabModal } from "@/components/visitor/LabModal";

import type { UserProfile } from "@/types/user.types";
import type { Exhibit, LearningPathContent } from "@/types/exhibit.types";
import type { CheckinMedia } from "@/types/tracking.types";

interface ExhibitDetailContentProps {
  exhibitId: string;
}

export function ExhibitDetailContent({ exhibitId }: ExhibitDetailContentProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [exhibit, setExhibit] = useState<Exhibit | null>(null);
  const [learningContent, setLearningContent] = useState<LearningPathContent | null>(null);
  const [mediaList, setMediaList] = useState<CheckinMedia[]>([]);
  const [interactionId, setInteractionId] = useState<number | null>(null);
  const [activeMedia, setActiveMedia] = useState<"audio" | "video" | "infographic" | "lab" | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkoutInFlight = useRef(false);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");

  const [checkInTime] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const stored = sessionStorage.getItem("eis_current_checkin_time");
      if (stored) return stored;
      const now = new Date().toISOString();
      sessionStorage.setItem("eis_current_checkin_time", now);
      return now;
    }
    return new Date().toISOString();
  });

  // Load profile and exhibit details on mount
  useEffect(() => {
    async function loadData() {
      try {
        const profileRes = await getUserProfile();
        if (profileRes.success) {
          setProfile(profileRes.data);
        }

        // Retrieve from sessionStorage
        const storedExhibit = sessionStorage.getItem("eis_current_exhibit");
        const storedContents = sessionStorage.getItem("eis_current_learning_contents");
        const storedMedia = sessionStorage.getItem("eis_current_media");
        const storedIntId = sessionStorage.getItem("eis_current_interaction_id");

        if (storedExhibit) {
          const parsedExhibit = JSON.parse(storedExhibit) as Exhibit;
          // Ensure it matches the requested ID
          if (parsedExhibit.id.toString() === exhibitId) {
            setExhibit(parsedExhibit);
          }
        }

        if (storedContents) {
          const parsedContents = JSON.parse(storedContents) as LearningPathContent[];
          if (parsedContents && parsedContents.length > 0) {
            setLearningContent(parsedContents[0]);
          }
        }

        if (storedMedia) {
          const parsedMedia = JSON.parse(storedMedia) as CheckinMedia[];
          setMediaList(parsedMedia);
        }

        if (storedIntId) {
          const id = Number(storedIntId);
          if (Number.isSafeInteger(id) && id > 0) setInteractionId(id);
        }

      } catch (err) {
        console.error("Error loading exhibit data:", err);
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, [exhibitId]);

  // Handle redirect if no session data is present
  useEffect(() => {
    if (!isLoading && !exhibit) {
      toast.warning("Silakan scan QR Code kandang terlebih dahulu.");
      router.push(ROUTES.home);
    }
  }, [isLoading, exhibit, router, toast]);

  // Duration Timer logic
  useEffect(() => {
    if (!checkInTime) return;
    const start = new Date(checkInTime).getTime();

    const interval = setInterval(() => {
      const diffMs = Date.now() - start;
      if (diffMs <= 0) {
        setElapsedTime("00:00:00");
        return;
      }

      const totalSec = Math.floor(diffMs / 1000);
      const hrs = Math.floor(totalSec / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;

      const formattedHrs = hrs.toString().padStart(2, "0");
      const formattedMins = mins.toString().padStart(2, "0");
      const formattedSecs = secs.toString().padStart(2, "0");

      setElapsedTime(`${formattedHrs}:${formattedMins}:${formattedSecs}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [checkInTime]);

  // Handle back navigation
  const handleBack = () => {
    router.push(ROUTES.home);
  };

  // Handle exhibit checkout
  const handleCheckout = async () => {
    if (!interactionId) {
      router.push(ROUTES.scan);
      return;
    }
    if (checkoutInFlight.current) return;

    checkoutInFlight.current = true;
    setIsCheckoutLoading(true);
    setCheckoutError(null);
    try {
      const checkoutRes = await checkoutExhibit({ interactionId });
      if (!checkoutRes.success && checkoutRes.error.code !== "INTERACTION_ALREADY_CLOSED") {
        setCheckoutError(checkoutRes.error.message);
        return;
      }

      sessionStorage.removeItem("eis_current_exhibit");
      sessionStorage.removeItem("eis_current_interaction_id");
      sessionStorage.removeItem("eis_current_learning_contents");
      sessionStorage.removeItem("eis_current_media");
      sessionStorage.removeItem("eis_current_checkin_time");
      toast.success("Kunjungan di kandang ini selesai.");
      router.replace(ROUTES.home);
    } catch (err) {
      console.error("Checkout error:", err);
      setCheckoutError("Durasi kunjungan belum berhasil disimpan.");
    } finally {
      checkoutInFlight.current = false;
      setIsCheckoutLoading(false);
    }
  };

  if (isLoading || !exhibit) {
    return <PageLoader text="Memuat konten kandang..." minHeight="min-h-[600px]" />;
  }

  // Calculate local time display
  const checkInHourFormatted = checkInTime
    ? new Date(checkInTime).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }) + " WIB"
    : "10:00 WIB";

  // Determine age category label
  const userAge = profile?.age ?? 20;
  let ageCategoryTag = "KONTEN DEWASA";
  if (userAge >= 5 && userAge <= 11) ageCategoryTag = "KONTEN ANAK-ANAK";
  else if (userAge >= 12 && userAge <= 17) ageCategoryTag = "KONTEN REMAJA";

  const emoji = exhibit.emoji || "🐯";
  const zoneName = exhibit.zoneName || exhibit.zone || "Kandang Satwa";
  const exhibitName = exhibit.name || "Kandang Satwa";
  const learningTitle = learningContent?.contentTitle || learningContent?.title || `${exhibitName} & Krisis Konservasi`;
  const learningBody = learningContent?.contentBody || learningContent?.body;

  return (
    <PageTransition className="w-full min-h-dvh bg-[#f7faf6] relative overflow-x-clip flex flex-col">
      {/* Decorative Ambient Background Blobs */}
      <div className="absolute right-[-100px] top-[150px] w-[350px] h-[350px] rounded-full bg-primary/5 blur-3xl z-0 pointer-events-none" />
      <div className="absolute left-[-100px] bottom-[200px] w-[300px] h-[300px] rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none" />

      <header className="overflow-hidden rounded-b-3xl bg-gradient-to-br from-primary via-on-primary-fixed-variant to-[#002f12] text-on-primary">
        <div className="relative isolate flex aspect-video items-center justify-center overflow-hidden sm:aspect-[3/1]">
          {exhibit.imageUrl ? (
            <motion.img
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              src={exhibit.imageUrl}
              alt={exhibitName}
              className="absolute inset-0 size-full object-cover"
            />
          ) : (
            <span aria-hidden="true" className="text-[clamp(3.5rem,18vw,6rem)] drop-shadow-lg">{emoji}</span>
          )}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/55 via-transparent to-black/20" />
          <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 px-edge-margin pt-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Kembali"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/45 text-white transition-colors hover:bg-black/65"
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
            </button>
            <span className="flex min-w-0 max-w-[75%] items-center gap-1.5 rounded-full bg-black/55 px-3 py-2 text-xs font-semibold text-white">
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary-fixed" />
              <span className="min-w-0 [overflow-wrap:anywhere]">{zoneName}</span>
            </span>
          </div>
        </div>
        <div className="px-edge-margin py-4 sm:py-6">
          <span className="inline-flex items-center gap-2 text-xs font-semibold text-primary-fixed">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary-fixed" />
            Sedang Dikunjungi
          </span>
          <h1 className="mt-1.5 max-w-2xl text-balance [overflow-wrap:anywhere] font-plus-jakarta-sans text-[clamp(1.375rem,5.8vw,2.25rem)] font-extrabold leading-tight">
            {exhibitName}
          </h1>
        </div>
      </header>

      {/* Main Content Card Canvas */}
      <main className="flex-1 px-edge-margin py-4 relative z-20 sm:py-6">
        <div className="bg-gradient-to-b from-white/95 to-white/85 border border-white/50 shadow-xl shadow-primary/5 rounded-3xl p-4 sm:p-6 backdrop-blur-lg flex flex-col gap-4 fade-in-up">
          
          {/* Header Info: Age & Check-in Time */}
          <div className="flex flex-wrap justify-between items-center gap-x-3 gap-y-2 pb-3 border-b border-outline-variant/10">
            <div className="inline-flex items-center gap-1.5 bg-primary/10 px-3.5 py-1.5 rounded-full border border-primary/10 select-none">
              <User className="w-3.5 h-3.5 text-primary animate-pulse" />
              <span className="font-plus-jakarta-sans text-[10px] font-black tracking-widest uppercase text-primary leading-none">
                {ageCategoryTag}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-on-surface-variant/80 font-inter text-[11px] font-semibold">
              <Clock className="w-3.5 h-3.5 text-primary" />
              <span>Check-in: {checkInHourFormatted}</span>
            </div>
          </div>

          <div className="grid min-w-0 gap-4 sm:grid-cols-2 sm:gap-6">
            <section className="flex min-w-0 flex-col gap-3">
              <h2 className="text-balance font-plus-jakarta-sans text-lg font-extrabold leading-snug tracking-tight text-on-surface">
                {learningTitle}
              </h2>
              {learningBody ? (
                <div
                  className="rich-text-content font-inter text-sm leading-relaxed text-on-surface-variant"
                  dangerouslySetInnerHTML={{ __html: learningBody }}
                />
              ) : (
                <p className="whitespace-pre-wrap font-inter text-sm leading-relaxed text-on-surface-variant">{exhibit.description}</p>
              )}
            </section>

            <section className="flex min-w-0 flex-col gap-3 border-t border-outline-variant/25 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
              <h3 className="flex items-center gap-2 font-plus-jakarta-sans text-sm font-bold text-on-surface">
                <Sparkles aria-hidden="true" className="size-4 shrink-0 text-primary" />
                Aktivitas Pembelajaran
              </h3>
              <MediaGrid
                interactionId={interactionId}
                onMediaClick={(type) => setActiveMedia(type)}
              />
            </section>
          </div>

        </div>
      </main>

      {/* Media Player Modals */}
      <AudioPlayerModal
        isOpen={activeMedia === "audio"}
        onClose={() => setActiveMedia(null)}
        exhibitName={exhibit?.name ?? "Satwa"}
        audioUrl={mediaList.find((m) => m.mediaType === "AUDIO")?.fileUrl}
      />
      <VideoPlayerModal
        isOpen={activeMedia === "video"}
        onClose={() => setActiveMedia(null)}
        exhibitName={exhibit?.name ?? "Satwa"}
        videoUrl={mediaList.find((m) => m.mediaType === "VIDEO")?.fileUrl}
      />
      <InfographicModal
        isOpen={activeMedia === "infographic"}
        onClose={() => setActiveMedia(null)}
        exhibitName={exhibit?.name ?? "Satwa"}
        imageUrl={mediaList.find((m) => m.mediaType === "IMAGE_INFOGRAPHIC")?.fileUrl}
      />
      <LabModal
        isOpen={activeMedia === "lab"}
        onClose={() => setActiveMedia(null)}
        exhibitName={exhibit?.name ?? "Satwa"}
      />

      {/* Bottom Action Bar */}
      <div className="sticky bottom-0 w-full bg-white/95 backdrop-blur-lg border-t border-outline-variant/25 z-40 shadow-lg">
        {checkoutError && (
          <p role="alert" className="mx-auto max-w-md px-edge-margin pt-3 text-sm text-error">
            {checkoutError} Coba lagi untuk menyimpan durasi kunjungan.
          </p>
        )}
        {!interactionId && (
          <p className="mx-auto max-w-md px-edge-margin pt-3 text-sm text-on-surface-variant">
            Data check-in belum tersedia. Pindai ulang kode kandang ini.
          </p>
        )}
        <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-edge-margin pt-3 pb-visitor-safe fade-in-up" style={{ animationDelay: "300ms" }}>
          <div className="flex flex-col select-none">
            <span className="font-plus-jakarta-sans text-[9px] font-extrabold tracking-widest uppercase text-outline/80 mb-1">
              DURASI
            </span>
            <div className="flex items-center gap-1.5 text-on-surface">
              <Timer className="w-4 h-4 text-primary" />
              <span className="font-plus-jakarta-sans text-[15px] font-black tracking-wider leading-none">{elapsedTime}</span>
            </div>
          </div>
          <button
            onClick={handleCheckout}
            disabled={isCheckoutLoading}
            className="min-h-12 min-w-0 flex-1 bg-error hover:brightness-105 disabled:opacity-50 text-white rounded-full px-3 py-2 flex items-center justify-center gap-2 font-plus-jakarta-sans text-sm font-bold transition-all shadow-md shadow-red-500/10 cursor-pointer select-none active:scale-[0.98]"
          >
            {isCheckoutLoading ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <span>{!interactionId ? "Pindai Ulang" : checkoutError ? "Coba Lagi Checkout" : "Selesai di Kandang"}</span>
                <Check aria-hidden="true" className="w-4 h-4 shrink-0 text-white stroke-[3]" />
              </>
            )}
          </button>
        </div>
      </div>
    </PageTransition>
  );
}
