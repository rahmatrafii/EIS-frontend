"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BookOpen, Check, Clock, Loader2, MapPin, PawPrint, QrCode, Timer } from "lucide-react";

import { APP_NAME } from "@/constants/env";
import { getUserProfile } from "@/services/auth.service";
import { checkoutExhibit } from "@/services/track.service";
import { useToast } from "@/stores/ToastContext";
import { ROUTES } from "@/constants/routes";
import { PageTransition } from "@/components/layout/PageTransition";
import { MediaImage } from "@/components/ui/MediaImage";
import { MediaGrid } from "@/components/visitor/MediaGrid";
import { AudioPlayerModal } from "@/components/visitor/AudioPlayerModal";
import { VideoPlayerModal } from "@/components/visitor/VideoPlayerModal";
import { InfographicModal } from "@/components/visitor/InfographicModal";
import { LabModal } from "@/components/visitor/LabModal";
import { CHECK_IN_TIME_KEY, formatVisitTime, readCheckInStart } from "@/lib/exhibit-time";
import { getAgeCategoryLabel } from "@/lib/age";
import { cn } from "@/lib/cn";

import type { UserProfile } from "@/types/user.types";
import type { Exhibit, LearningPathContent, MediaType } from "@/types/exhibit.types";
import type { CheckinMedia } from "@/types/tracking.types";

import styles from "./exhibit-detail.module.css";
import visitStyles from "@/components/visitor/visit.module.css";

interface ExhibitDetailContentProps {
  exhibitId: string;
}

const tigerIllustration = {
  src: "/images/exhibit/harimau-sumatra.webp",
  alt: "Ilustrasi Harimau Sumatra merunduk di antara rerumputan",
  caption: "Amati bagaimana belang harimau menyatu dengan bayangan rerumputan.",
};

function prepareLearningContent(content: LearningPathContent) {
  const title = content.contentTitle?.trim() || content.title?.trim();
  const template = document.createElement("template");
  // The check-in API already sanitizes the HTML before saving it to the visit session.
  template.innerHTML = content.contentBody?.trim() || content.body?.trim() || "";
  const sources: string[] = [];

  for (const block of Array.from(template.content.children)) {
    if (block.tagName !== "P") continue;
    const text = block.textContent?.trim() ?? "";
    const isReference = /^rujukan materi\s*:?$/iu.test(text);
    const isPhotoCredit = /^(?:foto oleh\b|kredit foto\s*:|foto diperkecil\b)/iu.test(text);

    if (isPhotoCredit || (isReference && block.querySelector("a[href]"))) {
      sources.push(block.outerHTML);
    }
    if (!text || isReference || isPhotoCredit) block.remove();
  }

  return { title, body: template.innerHTML.trim(), sources: sources.join("") };
}

export function ExhibitDetailContent({ exhibitId }: ExhibitDetailContentProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [exhibit, setExhibit] = useState<Exhibit | null>(null);
  const [learningContent, setLearningContent] = useState<ReturnType<typeof prepareLearningContent> | null>(null);
  const [mediaList, setMediaList] = useState<CheckinMedia[]>([]);
  const [interactionId, setInteractionId] = useState<number | null>(null);
  const [activeMedia, setActiveMedia] = useState<MediaType | null>(null);
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null);
  const [failedReadingImage, setFailedReadingImage] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isCheckoutLoading, setIsCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const checkoutInFlight = useRef(false);
  const [elapsedTime, setElapsedTime] = useState("00:00:00");

  const [checkInTime, setCheckInTime] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void getUserProfile(controller.signal).then((response) => {
      if (!controller.signal.aborted && response.success) setProfile(response.data);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const storedExhibit = sessionStorage.getItem("eis_current_exhibit");
        const storedContents = sessionStorage.getItem("eis_current_learning_contents");
        const storedMedia = sessionStorage.getItem("eis_current_media");
        const storedIntId = sessionStorage.getItem("eis_current_interaction_id");

        const parsedExhibit = storedExhibit ? JSON.parse(storedExhibit) as Exhibit : null;
        if (parsedExhibit?.id.toString() !== exhibitId) {
          setExhibit(null);
          return;
        }
        setExhibit(parsedExhibit);

        const parsedContents = storedContents ? JSON.parse(storedContents) as LearningPathContent[] : null;
        const firstContent = parsedContents?.[0];
        setLearningContent(firstContent ? prepareLearningContent(firstContent) : null);
        const parsedMedia = storedMedia ? JSON.parse(storedMedia) as CheckinMedia[] : null;
        setMediaList(parsedMedia ?? []);

        const id = Number(storedIntId);
        const validInteractionId = Number.isSafeInteger(id) && id > 0 ? id : null;
        setInteractionId(validInteractionId);
        setCheckInTime(validInteractionId
          ? readCheckInStart(sessionStorage.getItem(CHECK_IN_TIME_KEY), exhibitId, validInteractionId)
          : null);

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

    const tick = () => {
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
    };
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);

    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [checkInTime]);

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
      sessionStorage.removeItem(CHECK_IN_TIME_KEY);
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

  const exhibitName = exhibit?.name || "Kandang satwa";
  const zoneName = exhibit?.zoneName || exhibit?.zone;
  const photo = exhibit?.imageUrl?.trim();
  const hasPhoto = photo && photo !== failedPhoto;
  const learningTitle = learningContent?.title?.replace(/\s+[?–—-]\s+(?:anak-anak|remaja|dewasa)$/iu, "")
    || `Tentang ${exhibitName}`;
  const learningBody = learningContent?.body;
  const description = exhibit?.description?.trim();
  const checkInHourFormatted = formatVisitTime(checkInTime) ?? "Belum tercatat";

  const infographic = mediaList.find((item) => item.mediaType === "IMAGE_INFOGRAPHIC" && item.fileUrl?.trim());
  const mediaUrls = {
    audio: mediaList.find((item) => item.mediaType === "AUDIO" && item.fileUrl?.trim())?.fileUrl.trim(),
    video: mediaList.find((item) => item.mediaType === "VIDEO" && item.fileUrl?.trim())?.fileUrl.trim(),
    infographic: infographic?.fileUrl.trim(),
  };
  const hasTigerIllustration = exhibitName.trim().toLowerCase() === "harimau sumatra";
  const infographicTitle = infographic?.title?.trim() || `Infografis ${exhibitName}`;
  const readingVisual = hasTigerIllustration
    ? tigerIllustration
    : mediaUrls.infographic && mediaUrls.infographic !== photo
      ? { src: mediaUrls.infographic, alt: infographicTitle, caption: infographicTitle }
      : null;

  return (
    <>
      <PageTransition className={cn(visitStyles.page, styles.page)}>
        <header className={cn(visitStyles.topbar, styles.topbar, styles.wrap)}>
          <Link href={ROUTES.home} className={visitStyles.iconButton} aria-label="Kembali ke beranda">
            <ArrowLeft aria-hidden="true" size={20} />
          </Link>
          <span className={cn(visitStyles.brand, styles.brand)}>
            <Image src="/images/logo.svg" alt="" width={28} height={28} />
            {APP_NAME}
          </span>
        </header>

        {isLoading || !exhibit ? (
          <main className={cn(styles.wrap, styles.loading)} aria-busy="true">
            <p role="status">
              <Loader2 aria-hidden="true" size={20} className="motion-safe:animate-spin" />
              {isLoading ? "Memuat detail kandang…" : "Mengalihkan ke beranda…"}
            </p>
          </main>
        ) : (
          <>
            <main className={cn(styles.wrap, styles.main)}>
              <section className={styles.hero} aria-labelledby="exhibit-title">
                <div className={styles.photo}>
                  {hasPhoto ? (
                    <MediaImage
                      src={photo}
                      alt={`Foto ${exhibitName}`}
                      fill
                      sizes="(min-width: 960px) 560px, (min-width: 720px) 60vw, calc(100vw - 32px)"
                      loading="eager"
                      fetchPriority="high"
                      className={styles.photoImage}
                      onError={() => setFailedPhoto(photo)}
                    />
                  ) : (
                    <div className={styles.photoFallback}>
                      <Image
                        src="/images/welcome/rainforest.webp"
                        alt=""
                        fill
                        sizes="(min-width: 960px) 560px, 100vw"
                        className={styles.photoImage}
                      />
                      <span>
                        <PawPrint aria-hidden="true" size={24} />
                        Foto satwa belum tersedia
                      </span>
                    </div>
                  )}
                </div>

                <div className={styles.identity}>
                  {zoneName && (
                    <p className={styles.zone}>
                      <MapPin aria-hidden="true" size={16} />
                      {zoneName}
                    </p>
                  )}
                  <h1 id="exhibit-title">{exhibitName}</h1>

                  {interactionId && (
                    <div className={styles.visitMeta}>
                      <p className={styles.visitStatus}>Sedang dikunjungi</p>
                      <p className={styles.checkIn}>
                        <Clock aria-hidden="true" size={15} />
                        <span>Check-in: {checkInHourFormatted}</span>
                      </p>
                    </div>
                  )}
                </div>
              </section>

              <section className={cn(styles.activities, styles.reveal)} aria-labelledby="exhibit-activities">
                <h2 id="exhibit-activities">Jelajahi aktivitas</h2>
                <MediaGrid interactionId={interactionId} mediaUrls={mediaUrls} onMediaClick={setActiveMedia} />
              </section>

              <article className={cn(styles.reading, styles.reveal)} aria-labelledby="exhibit-reading">
                <header className={styles.readingHeader}>
                  <div className={styles.readingHeading}>
                    <span className={styles.bookIcon}>
                      <BookOpen aria-hidden="true" size={18} />
                    </span>
                    <h2 id="exhibit-reading">{learningTitle}</h2>
                  </div>
                  {learningBody && profile && <p className={styles.ageLabel}>{getAgeCategoryLabel(profile.age)}</p>}
                </header>

                {readingVisual && readingVisual.src !== failedReadingImage ? (
                  <figure className={styles.readingFigure}>
                    <div className={cn(styles.readingImage, !hasTigerIllustration && styles.infographic)}>
                      <MediaImage
                        src={readingVisual.src}
                        alt={readingVisual.alt}
                        fill
                        sizes="(min-width: 960px) 390px, (min-width: 720px) 44vw, calc(100vw - 64px)"
                        onError={() => setFailedReadingImage(readingVisual.src)}
                      />
                    </div>
                    <figcaption>{readingVisual.caption}</figcaption>
                  </figure>
                ) : (
                  <div className={cn(styles.readingFigure, styles.readingImage, styles.readingDecoration)} aria-hidden="true" />
                )}

                <div className={styles.readingText}>
                  {learningBody ? (
                    <div className="rich-text-content" dangerouslySetInnerHTML={{ __html: learningBody }} />
                  ) : (
                    <p className={styles.description}>
                      {description || "Materi bacaan untuk satwa ini belum tersedia."}
                    </p>
                  )}
                </div>
              </article>

              {learningContent?.sources && (
                <details key={exhibit.id} className={styles.sources}>
                  <summary>Sumber dan kredit</summary>
                  <div dangerouslySetInnerHTML={{ __html: learningContent.sources }} />
                </details>
              )}
            </main>

            <footer className={styles.footer} aria-label="Selesaikan kunjungan kandang">
              <div className={cn(styles.wrap, styles.footerInner)}>
                {checkoutError && (
                  <p role="alert" className={styles.checkoutError}>
                    {checkoutError} Coba lagi untuk menyimpan durasi kunjungan.
                  </p>
                )}
                <div className={styles.footerActions}>
                  {interactionId ? (
                    <div className={styles.duration}>
                      <Timer aria-hidden="true" size={20} />
                      <div>
                        <p>Durasi kunjungan</p>
                        <p className={styles.durationValue}>{checkInTime ? elapsedTime : "Belum tercatat"}</p>
                      </div>
                    </div>
                  ) : (
                    <p className={styles.checkoutNotice}>Check-in belum tercatat.</p>
                  )}

                  <button
                    type="button"
                    onClick={handleCheckout}
                    disabled={isCheckoutLoading}
                    className={cn(visitStyles.primary, styles.checkout)}
                  >
                    {isCheckoutLoading ? (
                      <>
                        Menyimpan…
                        <Loader2 aria-hidden="true" size={18} className="motion-safe:animate-spin" />
                      </>
                    ) : !interactionId ? (
                      <>
                        Pindai ulang
                        <QrCode aria-hidden="true" size={18} />
                      </>
                    ) : (
                      <>
                        {checkoutError ? "Coba lagi" : "Selesai di kandang"}
                        <Check aria-hidden="true" size={18} />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </footer>
          </>
        )}
      </PageTransition>

      {exhibit && (
        <>
          <AudioPlayerModal
            isOpen={activeMedia === "audio"}
            onClose={() => setActiveMedia(null)}
            exhibitName={exhibitName}
            audioUrl={mediaUrls.audio}
          />
          <VideoPlayerModal
            isOpen={activeMedia === "video"}
            onClose={() => setActiveMedia(null)}
            exhibitName={exhibitName}
            videoUrl={mediaUrls.video}
          />
          <InfographicModal
            isOpen={activeMedia === "infographic"}
            onClose={() => setActiveMedia(null)}
            exhibitName={exhibitName}
            imageUrl={mediaUrls.infographic}
          />
          <LabModal
            isOpen={activeMedia === "lab"}
            onClose={() => setActiveMedia(null)}
            exhibitName={exhibitName}
          />
        </>
      )}
    </>
  );
}
