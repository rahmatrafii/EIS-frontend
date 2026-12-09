// src/app/(auth)/verify-otp/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Check } from "lucide-react";

import { MobileShell } from "@/components/layout/visitor/MobileShell";
import { PageTransition } from "@/components/layout/PageTransition";
import { PageHeader } from "@/components/layout/visitor/PageHeader";
import { Button } from "@/components/ui/Button";
import { OtpInput } from "@/components/auth/OtpInput";
import { OtpCountdown } from "@/components/auth/OtpCountdown";
import { useToast } from "@/stores/ToastContext";
import { verifyOtp, requestOtp } from "@/services/auth.service";
import { saveToken, saveActiveSessionId } from "@/lib/token";
import { getSessionHistory } from "@/services/session.service";
import { getQuizResult } from "@/services/quiz.service";
import { ROUTES } from "@/constants/routes";

export default function VerifyOtpPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState<string>("");
  const [otp, setOtp] = useState<string>("");
  const [isVerifying, setIsVerifying] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [shakeTrigger, setShakeTrigger] = useState<boolean>(false);
  
  // key untuk me-reset state internal komponen timer OtpCountdown saat Kirim Ulang
  const [timerKey, setTimerKey] = useState<number>(0);

  // Ambil e-mail dari sessionStorage saat mount
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (typeof window !== "undefined") {
        const storedEmail = sessionStorage.getItem("email");
        if (!storedEmail) {
          toast.warning("Silakan isi registrasi terlebih dahulu.");
          router.replace(ROUTES.register);
          return;
        }
        setEmail(storedEmail);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [router, toast]);

  // Callback dari OtpCountdown saat timer habis (00:00)
  function handleCountdownComplete() {
    setCanResend(true);
  }

  // Handler verifikasi kode OTP
  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 6 || isVerifying) return;

    setIsVerifying(true);
    setErrorMsg(null);
    setShakeTrigger(false);

    try {
      const result = await verifyOtp({
        email: email,
        otp: otp,
      });

      if (!result.success) {
        setErrorMsg(result.error.message || "Kode OTP yang kamu masukkan salah.");
        setShakeTrigger(true);
        setIsVerifying(false);

        // Reset shake trigger setelah animasi getar selesai
        setTimeout(() => {
          setShakeTrigger(false);
        }, 500);
        return;
      }

      toast.success("Verifikasi berhasil!");

      // Simpan token JWT ke localStorage
      saveToken(result.data.token);

      // Simpan cookie sinyal auth untuk middleware server-side (SOP-07)
      document.cookie = `eis_auth=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      document.cookie = `eis_role=${result.data.user.role}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      // Redirect ke halaman dashboard /home jika ada sesi aktif yang sudah pre-test, atau ke pre-zoo test (SOP-13 V-03)
      const historyResult = await getSessionHistory();
      if (historyResult.success) {
        const activeDbSession = historyResult.data.find((s) => !s.isCompleted);
        if (activeDbSession) {
          saveActiveSessionId(activeDbSession.id.toString());
          const quizResult = await getQuizResult(activeDbSession.id);
          if (quizResult.success && quizResult.data.hasPreZoo) {
            router.push(ROUTES.home);
            return;
          }
        }
      }
      router.push(ROUTES.quiz.preZoo);
    } catch {
      toast.error("Terjadi kesalahan sistem saat memverifikasi. Silakan coba lagi.");
      setIsVerifying(false);
    }
  }

  // Handler kirim ulang kode OTP
  async function handleResend() {
    if (!canResend || isResending) return;

    setIsResending(true);
    setErrorMsg(null);
    setShakeTrigger(false);

    try {
      const result = await requestOtp(email);

      if (!result.success) {
        toast.error(result.error.message || "Gagal mengirim ulang OTP.");
        setIsResending(false);
        return;
      }

      toast.success("Kode OTP baru telah dikirim ke email.");
      setOtp(""); // Clear OTP input state
      setCanResend(false);
      setIsResending(false);
      
      // Increment timerKey untuk memaksa reset komponen OtpCountdown
      setTimerKey((prev) => prev + 1);
    } catch {
      toast.error("Terjadi kesalahan sistem saat mengirim ulang OTP.");
      setIsResending(false);
    }
  }

  // Mencegah rendering penuh jika email kosong (menghindari visual flash sebelum redirect)
  if (!email) {
    return (
      <MobileShell>
        <div className="flex items-center justify-center min-h-screen bg-surface-container-low text-on-surface">
          <p className="font-inter text-sm">Loading...</p>
        </div>
      </MobileShell>
    );
  }

  return (
    <MobileShell>
      <PageTransition className="sm:flex-row sm:items-stretch sm:bg-surface">
        {/* Header Section (approx 40% width on tablet) */}
        <section className="bg-gradient-to-br from-primary via-on-primary-fixed-variant to-[#002f12] pt-4 pb-9 px-edge-margin relative sm:flex sm:w-2/5 sm:shrink-0 sm:flex-col sm:justify-center sm:rounded-r-3xl sm:px-6 sm:py-12 md:px-10 overflow-hidden">
          {/* Glow Effect */}
          <div
            aria-hidden="true"
            className="absolute w-72 h-72 rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none"
          ></div>
          
          <PageHeader
            backHref={ROUTES.register}
            className="mb-3 sm:absolute sm:top-4 sm:left-edge-margin sm:mb-0 sm:w-auto"
          />

          <div className="text-center sm:text-left z-10 relative sm:mt-8 select-none">
            <span className="block text-[10px] md:text-[12px] uppercase tracking-[0.25em] text-[#95f8a7] font-bold mb-2">
              Zoo Exploration
            </span>
            <h1 className="font-plus-jakarta-sans text-[26px] md:text-[34px] font-bold text-on-primary mb-2 leading-[1.3]">
              Verifikasi Email
            </h1>
            <p className="font-inter text-[14px] md:text-[16px] text-on-primary/80 leading-[1.6]">
              Verifikasi identitas penjelajahmu
            </p>
          </div>
        </section>

        {/* Main Canvas Area (approx 60% width on tablet) */}
        <main className="flex-1 bg-surface-container-lowest rounded-t-3xl sm:rounded-none px-edge-margin pt-6 pb-visitor-safe sm:px-6 sm:py-8 md:px-10 z-20 relative flex min-w-0 flex-col items-center sm:justify-center -mt-5 sm:mt-0">
          <div className="w-full max-w-[400px] mx-auto flex flex-col justify-center items-center">
            {/* Illustration envelope */}
            <div className="size-16 sm:size-20 bg-surface-container-high rounded-full flex items-center justify-center mb-4 shadow-sm">
              <Mail className="size-8 sm:size-10 text-primary stroke-[1.5]" />
            </div>

            {/* Instructions */}
            <div className="text-center mb-8 w-full">
              <h2 className="font-plus-jakarta-sans text-[24px] font-bold text-on-surface mb-2 leading-[1.3]">
                Cek emailmu!
              </h2>
              <p className="font-inter text-[14px] text-on-surface-variant mb-2 leading-[1.6]">
                Kami mengirim kode 6 digit ke<br />
                <span className="font-bold text-primary [overflow-wrap:anywhere]">{email}</span>
              </p>
              <p className="font-plus-jakarta-sans text-[12px] font-bold tracking-wider uppercase text-outline">
                Kode berlaku selama 10 menit
              </p>
            </div>

            {/* Form OTP Input */}
            <form onSubmit={handleVerify} className="w-full flex flex-col items-center">
              
              {/* Input boxes */}
              <OtpInput
                length={6}
                onChange={setOtp}
                disabled={isVerifying}
                hasError={!!errorMsg}
                shakeTrigger={shakeTrigger}
              />

              {/* Error Message */}
              {errorMsg && (
                <p className="text-error font-inter text-[14px] text-center mb-4 mt-1 animate-fade-in-up">
                  {errorMsg}
                </p>
              )}

              {/* Visual Countdown Timer */}
              <div className="text-center mb-8 h-6 flex items-center justify-center">
                {!canResend ? (
                  <OtpCountdown
                    key={timerKey}
                    duration={600}
                    onComplete={handleCountdownComplete}
                  />
                ) : (
                  <p className="font-inter text-[14px] text-error font-semibold">
                    Kode sudah kadaluarsa
                  </p>
                )}
              </div>

              {/* Verify Submit Button */}
              <Button
                type="submit"
                size="lg"
                isLoading={isVerifying}
                disabled={otp.length < 6 || isVerifying}
                className="min-h-12 w-full px-4 py-2.5 bg-primary text-on-primary rounded-full font-plus-jakarta-sans text-base font-semibold flex items-center justify-center gap-2 active:scale-95 duration-100 shadow-lg cursor-pointer select-none"
              >
                <span>Verifikasi Sekarang</span>
                {!isVerifying && <Check className="h-5 w-5 ml-1" />}
              </Button>
            </form>

            {/* Resend OTP Block */}
            <div className="text-center mt-6">
              <p className="font-inter text-[14px] text-on-surface-variant">
                Tidak menerima kode?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={!canResend || isResending}
                  className="inline-flex min-h-11 items-center px-1 align-middle text-primary font-bold disabled:text-outline disabled:cursor-not-allowed transition-colors select-none cursor-pointer"
                >
                  {isResending ? "Mengirim..." : "Kirim ulang"}
                </button>
              </p>
            </div>
          </div>
        </main>
      </PageTransition>
    </MobileShell>
  );
}
