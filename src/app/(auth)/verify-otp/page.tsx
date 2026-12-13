// src/app/(auth)/verify-otp/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { AuthPage } from "@/components/auth/AuthPage";
import { AuthOtpForm } from "@/components/auth/AuthOtpForm";
import styles from "@/components/auth/auth.module.css";
import { useToast } from "@/stores/ToastContext";
import { verifyOtp, requestOtp } from "@/services/auth.service";
import { saveToken, saveActiveSessionId } from "@/lib/token";
import { getCurrentSessions } from "@/services/session.service";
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
      const historyResult = await getCurrentSessions();
      if (historyResult.success) {
        const activeDbSession = historyResult.data.activeSession;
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

      toast.info("Permintaan kode diterima. Periksa kotak masuk atau folder spam.");
      setCanResend(false);
      setIsResending(false);
      
      // Increment timerKey untuk memaksa reset komponen OtpCountdown
      setTimerKey((prev) => prev + 1);
    } catch {
      toast.error("Terjadi kesalahan sistem saat mengirim ulang OTP.");
      setIsResending(false);
    }
  }

  if (!email) {
    return (
      <div className={`${styles.page} ${styles.loading}`} role="status">
        Menyiapkan verifikasi…
      </div>
    );
  }

  return (
    <AuthPage
      title="Verifikasi email"
      description="Masukkan kode 6 digit untuk memverifikasi akunmu."
      animal="tiger"
      backHref={ROUTES.register}
    >
      <AuthOtpForm
        email={email}
        submitLabel="Verifikasi akun"
        canSubmit={otp.length === 6}
        isVerifying={isVerifying}
        isResending={isResending}
        canResend={canResend}
        timerKey={timerKey}
        error={errorMsg}
        shakeTrigger={shakeTrigger}
        onChange={setOtp}
        onSubmit={handleVerify}
        onResend={handleResend}
        onCountdownComplete={handleCountdownComplete}
      />
    </AuthPage>
  );
}
