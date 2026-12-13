// src/components/auth/LoginForm.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { AuthOtpForm } from "@/components/auth/AuthOtpForm";
import { useToast } from "@/stores/ToastContext";
import { requestOtp, verifyOtp } from "@/services/auth.service";
import { saveToken, getActiveSessionId, saveActiveSessionId } from "@/lib/token";
import { getVisitorReturnPath } from "@/lib/visitor-session";
import { getCurrentSessions } from "@/services/session.service";
import { getQuizResult } from "@/services/quiz.service";
import { validateEmail } from "@/lib/validators";
import { ROUTES } from "@/constants/routes";
import styles from "./auth.module.css";

interface LoginFormProps {
  step: "email" | "otp";
  setStep: (step: "email" | "otp") => void;
  email: string;
  setEmail: (email: string) => void;
}

export function LoginForm({ step, setStep, email, setEmail }: LoginFormProps) {
  const router = useRouter();
  const { toast } = useToast();

  const [otp, setOtp] = useState<string>("");
  const [emailError, setEmailError] = useState<string | undefined>(undefined);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isResending, setIsResending] = useState<boolean>(false);
  const [canResend, setCanResend] = useState<boolean>(false);
  const [shakeTrigger, setShakeTrigger] = useState<boolean>(false);
  const [timerKey, setTimerKey] = useState<number>(0);

  // Restore email from sessionStorage on mount (if available)
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedEmail = sessionStorage.getItem("loginEmail");
      if (savedEmail) {
        setEmail(savedEmail);
      }
    }
  }, [setEmail]);

  // Handle countdown timer completion
  function handleCountdownComplete() {
    setCanResend(true);
  }

  // Handle changes to email input
  function handleEmailChange(e: React.ChangeEvent<HTMLInputElement>) {
    setEmail(e.target.value);
    if (emailError) {
      setEmailError(undefined);
    }
  }

  // Handle Step 1 Submit: Request OTP
  async function handleSendOtp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const address = email.trim();
    if (!validateEmail(address)) {
      setEmailError(address ? "Format email tidak valid" : "Email harus diisi");
      e.currentTarget.querySelector("input")?.focus();
      return;
    }

    setIsSubmitting(true);
    setEmailError(undefined);

    try {
      const result = await requestOtp(address.toLowerCase());

      if (!result.success) {
        toast.error(result.error.message || "Gagal mengirim OTP. Silakan coba lagi.");
        setIsSubmitting(false);
        return;
      }

      // Save email for next step or restoration
      if (typeof window !== "undefined") {
        sessionStorage.setItem("loginEmail", address);
      }

      setStep("otp");
      setCanResend(false);
      setTimerKey((prev) => prev + 1);
    } catch {
      toast.error("Terjadi kesalahan sistem. Silakan coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  // Handle Step 2 Submit: Verify OTP
  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 6 || isSubmitting) return;

    setIsSubmitting(true);
    setOtpError(null);
    setShakeTrigger(false);

    try {
      const result = await verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otp,
      });

      if (!result.success) {
        setOtpError(result.error.message || "Kode OTP yang kamu masukkan salah.");
        setShakeTrigger(true);
        setIsSubmitting(false);

        // Reset shake trigger after animation finishes
        setTimeout(() => {
          setShakeTrigger(false);
        }, 500);
        return;
      }

      toast.success("Masuk berhasil!");

      // Save JWT to localStorage
      saveToken(result.data.token);

      // Set auth & role cookies for server-side middleware
      document.cookie = `eis_auth=1; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;
      document.cookie = `eis_role=${result.data.user.role}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      const redirect = getVisitorReturnPath(new URLSearchParams(window.location.search).get("redirect"));
      const activeSession = getActiveSessionId();
      if (activeSession) {
        router.push(redirect ?? ROUTES.home);
      } else {
        const historyResult = await getCurrentSessions();
        if (historyResult.success) {
          const activeDbSession = historyResult.data.activeSession;
          if (activeDbSession) {
            saveActiveSessionId(activeDbSession.id.toString());
            if (redirect) {
              router.push(redirect);
              return;
            }
            const quizResult = await getQuizResult(activeDbSession.id);
            if (quizResult.success && quizResult.data.hasPreZoo) {
              router.push(ROUTES.home);
              return;
            }
          }
        }
        router.push(redirect ?? ROUTES.quiz.preZoo);
      }
    } catch {
      toast.error("Terjadi kesalahan sistem saat memverifikasi. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  }

  // Handle Resend OTP Request
  async function handleResendOtp() {
    if (!canResend || isResending) return;

    setIsResending(true);
    setOtpError(null);
    setShakeTrigger(false);

    try {
      const result = await requestOtp(email.trim().toLowerCase());

      if (!result.success) {
        toast.error(result.error.message || "Gagal mengirim ulang OTP.");
        setIsResending(false);
        return;
      }

      toast.info("Permintaan kode diterima. Periksa kotak masuk atau folder spam.");
      setCanResend(false);
      setIsResending(false);
      setTimerKey((prev) => prev + 1); // Reset timer countdown
    } catch {
      toast.error("Terjadi kesalahan sistem saat mengirim ulang OTP.");
      setIsResending(false);
    }
  }

  if (step === "email") {
    return (
      <>
        <form onSubmit={handleSendOtp} noValidate method="post" className={styles.form}>
          <Input
            id="email"
            name="email"
            label="Email yang terdaftar"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="contoh@email.com"
            value={email}
            onChange={handleEmailChange}
            error={emailError}
            disabled={isSubmitting}
            required
          />
          <Button type="submit" size="lg" isLoading={isSubmitting} className={styles.submit}>
            Kirim kode masuk
            {!isSubmitting && <ArrowRight aria-hidden="true" size={18} />}
          </Button>
        </form>

        <p className={styles.alternate}>
          Belum punya akun? <Link href={ROUTES.register}>Daftar akun</Link>
        </p>
      </>
    );
  }

  return (
    <AuthOtpForm
      email={email}
      submitLabel="Masuk"
      canSubmit={otp.length === 6}
      isVerifying={isSubmitting}
      isResending={isResending}
      canResend={canResend}
      timerKey={timerKey}
      error={otpError}
      shakeTrigger={shakeTrigger}
      onChange={setOtp}
      onSubmit={handleVerifyOtp}
      onResend={handleResendOtp}
      onCountdownComplete={handleCountdownComplete}
    />
  );
}
