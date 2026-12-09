// src/app/(auth)/login/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { MobileShell } from "@/components/layout/visitor/MobileShell";
import { PageTransition } from "@/components/layout/PageTransition";
import { PageHeader } from "@/components/layout/visitor/PageHeader";
import { LoginForm } from "@/components/auth/LoginForm";
import { ROUTES } from "@/constants/routes";

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "otp">("email");
  const [email, setEmail] = useState<string>("");

  // Handle custom back action depending on current login step
  function handleBack() {
    if (step === "otp") {
      setStep("email");
    } else {
      router.push(ROUTES.welcome);
    }
  }

  return (
    <MobileShell>
      <PageTransition className="sm:flex-row sm:items-stretch sm:bg-surface">
        {/* Header/Info Section (approx 40% width on tablet) */}
        <section className="bg-gradient-to-br from-primary via-on-primary-fixed-variant to-[#002f12] pt-4 pb-9 px-edge-margin relative sm:flex sm:w-2/5 sm:shrink-0 sm:flex-col sm:justify-center sm:rounded-r-3xl sm:px-6 sm:py-12 md:px-10 overflow-hidden">
          {/* Glow Effect */}
          <div
            aria-hidden="true"
            className="absolute w-72 h-72 rounded-full bg-[#95f8a7]/10 blur-3xl z-0 pointer-events-none"
          ></div>

          <PageHeader 
            className="mb-3 sm:absolute sm:top-4 sm:left-edge-margin sm:mb-0 sm:w-auto"
            onBack={handleBack} 
          />

          <div className="text-center sm:text-left z-10 relative sm:mt-8 select-none">
            <span className="block text-[10px] md:text-[12px] uppercase tracking-[0.25em] text-[#95f8a7] font-bold mb-2">
              Zoo Exploration
            </span>
            <h1 className="font-plus-jakarta-sans text-[26px] md:text-[34px] font-bold text-on-primary mb-2 leading-[1.3]">
              {step === "otp" ? "Verifikasi Email" : "Masuk"}
            </h1>
            <p className="font-inter text-[14px] md:text-[16px] text-on-primary/80 leading-[1.6]">
              {step === "otp" 
                ? "Verifikasi identitas penjelajahmu" 
                : "Selamat datang kembali, Penjelajah!"}
            </p>
          </div>
        </section>

        {/* Content Area / Form Canvas (approx 60% width on tablet) */}
        <section className="flex-1 bg-surface-container-lowest rounded-t-3xl sm:rounded-none px-edge-margin pt-6 pb-visitor-safe sm:px-6 sm:py-8 md:px-10 z-20 relative min-w-0 sm:flex sm:flex-col sm:justify-center -mt-5 sm:mt-0">
          <div className="w-full max-w-[400px] mx-auto flex flex-col justify-center">
            <LoginForm 
              step={step} 
              setStep={setStep} 
              email={email} 
              setEmail={setEmail} 
            />
          </div>
        </section>
      </PageTransition>
    </MobileShell>
  );
}

