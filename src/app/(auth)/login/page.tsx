"use client";

import { useState } from "react";

import { AuthPage } from "@/components/auth/AuthPage";
import { LoginForm } from "@/components/auth/LoginForm";

export default function LoginPage() {
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState("");
  const isVerifying = step === "otp";

  return (
    <AuthPage
      title={isVerifying ? "Verifikasi email" : "Masuk ke akun"}
      description={isVerifying
        ? "Masukkan kode 6 digit untuk masuk ke akunmu."
        : "Gunakan email yang terdaftar untuk menerima kode masuk."}
      animal="macaw"
      onBack={isVerifying ? () => setStep("email") : undefined}
    >
      <LoginForm step={step} setStep={setStep} email={email} setEmail={setEmail} />
    </AuthPage>
  );
}
