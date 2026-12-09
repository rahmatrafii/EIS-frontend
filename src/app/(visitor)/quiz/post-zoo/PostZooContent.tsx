"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Check, X, RefreshCw, TrendingUp, AlertTriangle } from "lucide-react";

import { useSession } from "@/hooks/useSession";
import { useQuiz } from "@/hooks/useQuiz";
import { endSession } from "@/services/session.service";
import { getQuizResult } from "@/services/quiz.service";
import { ROUTES } from "@/constants/routes";
import { Button } from "@/components/ui/Button";
import { QuizOption } from "@/components/visitor/QuizOption";
import { PageLoader } from "@/components/ui/PageLoader";
import { clearActiveSessionId } from "@/lib/token";
import type { QuizResultComparison } from "@/types/quiz.types";

// Peta jawaban benar statis untuk seluruh 37 pertanyaan di database.
// Digunakan untuk menampilkan review detail jawaban benar/salah secara instan di Phase 2.
const CORRECT_OPTIONS_MAP: Record<number, "A" | "B" | "C" | "D"> = {
  1: "A", 2: "C", 3: "A", 4: "B", 5: "B", 6: "C", 7: "A", 8: "B", 9: "A", 10: "C",
  11: "A", 12: "C", 13: "B", 14: "B", 15: "A", 16: "B", 17: "B", 18: "B", 19: "B", 20: "C",
  21: "B", 22: "B", 23: "B", 24: "A", 25: "B", 26: "B", 27: "A", 28: "A", 29: "C", 30: "C",
  31: "B", 32: "C", 33: "B", 34: "B", 35: "B", 36: "B", 37: "B"
};

export function PostZooContent() {
  const router = useRouter();
  const { initializeSession, isLoading: isSessionLoading, error: sessionError } = useSession();
  const {
    quiz,
    currentIndex,
    currentQuestion,
    answers,
    isLoading: isQuizLoading,
    error: quizError,
    submittedResult,
    loadQuiz,
    selectAnswer,
    nextQuestion,
    prevQuestion,
    submitAnswers,
  } = useQuiz("POST_ZOO");

  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [phase, setPhase] = useState<"quiz" | "result">("quiz");
  const [showExitModal, setShowExitModal] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<QuizResultComparison | null>(null);
  const finishingRef = useRef(false);

  // Inisialisasi sesi kunjungan di awal load halaman
  const loadVisitQuiz = useCallback(async () => {
    try {
      const sessionId = await initializeSession({ createIfMissing: false });
      if (!sessionId) return;

      setActiveSessionId(sessionId);
      const result = await getQuizResult(sessionId);
      if (result.success && result.data.hasPostZoo) {
        setComparison(result.data);
      } else {
        await loadQuiz(sessionId);
      }
    } catch (err) {
      console.error("Initial load error:", err);
    } finally {
      setIsVerifying(false);
    }
  }, [initializeSession, loadQuiz]);

  useEffect(() => {
    const timer = window.setTimeout(loadVisitQuiz, 0);
    return () => window.clearTimeout(timer);
  }, [loadVisitQuiz]);

  const activeError = sessionError || (!quiz ? quizError : null);
  const isLoading = isSessionLoading || isQuizLoading;
  const preTestScore = comparison?.hasPreZoo === false ? null : comparison?.preZooScore ?? null;
  const postTestScore = comparison?.postZooScore ?? submittedResult?.finalScore;
  const knowledgeGain = preTestScore === null ? null : comparison?.knowledgeGain ?? null;

  // Fungsi dinamis untuk memetakan nama kandang dan emoji berdasarkan teks soal
  const getExhibitBadge = (questionText: string): string => {
    const text = questionText.toLowerCase();
    if (text.includes("singa")) return "🦁 Singa";
    if (text.includes("komodo")) return "🦎 Komodo";
    if (text.includes("harimau")) return "🐯 Harimau Sumatera";
    if (text.includes("gajah")) return "🐘 Gajah Sumatra";
    if (text.includes("orangutan")) return "🦧 Orangutan Kalimantan";
    if (text.includes("badak")) return "🦏 Badak Jawa";
    if (text.includes("penyu")) return "🐢 Penyu Raksasa";
    if (text.includes("burung") || text.includes("kolibri") || text.includes("pinguin") || text.includes("kelelawar")) return "🐦 Fauna Avian";
    return "🐾 Satwa ZOO";
  };

  async function handleFinishVisit() {
    if (!activeSessionId || finishingRef.current) return;

    finishingRef.current = true;
    setIsFinishing(true);
    setFinishError(null);

    try {
      let attempt = submittedResult;
      if (!attempt && !comparison?.hasPostZoo) {
        attempt = await submitAnswers(activeSessionId);
        if (!attempt) {
          // The server may have saved the answers before the response was lost.
          const result = await getQuizResult(activeSessionId);
          if (!result.success || !result.data.hasPostZoo) return;
          setComparison(result.data);
        }
      }

      const closure = await endSession(activeSessionId);
      if (!closure.success && closure.error.code !== "SESSION_ALREADY_ENDED") {
        setFinishError(closure.error.message);
        return;
      }

      clearActiveSessionId();

      if (!attempt) {
        router.replace(`${ROUTES.visitResult}?session_id=${activeSessionId}`);
        return;
      }

      const result = await getQuizResult(activeSessionId);
      if (result.success && result.data.hasPostZoo) setComparison(result.data);

      setPhase("result");
      window.scrollTo(0, 0);
    } catch (err) {
      console.error("Gagal menyelesaikan kuis:", err);
      setFinishError("Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      finishingRef.current = false;
      setIsFinishing(false);
    }
  }

  async function handleNextStep() {
    if (!quiz || !currentQuestion || !answers[currentQuestion.id]) return;
    if (currentIndex < quiz.questions.length - 1) {
      nextQuestion();
      return;
    }
    await handleFinishVisit();
  }

  // State: Loading
  if (isLoading || isFinishing || isVerifying) {
    return (
      <PageLoader
        text={isFinishing ? "Menyelesaikan kunjungan..." : "Menyiapkan kuis untuk Anda..."}
        minHeight="min-h-[60vh]"
      />
    );
  }

  // State: Error
  if (activeError) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center bg-background p-6 text-center min-h-[60vh]">
        <div className="p-4 bg-error-container/40 rounded-full mb-4">
          <RefreshCw className="h-8 w-8 text-error animate-spin" />
        </div>
        <h3 className="font-plus-jakarta-sans text-[18px] font-bold text-on-surface mb-2">
          Terjadi Kesalahan
        </h3>
        <p className="font-inter text-sm text-on-surface-variant mb-6 max-w-[280px]">
          {activeError}
        </p>
        <Button
          onClick={() => {
            setIsVerifying(true);
            void loadVisitQuiz();
          }}
          className="bg-primary text-on-primary px-6 rounded-full"
        >
          Coba Lagi
        </Button>
      </div>
    );
  }

  if (phase === "quiz" && (submittedResult || comparison?.hasPostZoo)) {
    return (
      <main className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-bold text-on-surface">Jawaban kuis akhir sudah tersimpan</h1>
        <div className="max-w-sm text-sm text-on-surface-variant">
          {finishError ? (
            <p role="alert" className="text-error">Kunjungan belum berhasil diakhiri. {finishError}</p>
          ) : (
            <p>Akhiri kunjungan untuk melihat ringkasan.</p>
          )}
        </div>
        <Button onClick={handleFinishVisit} className="min-h-12 rounded-full px-6">
          {finishError ? "Coba Lagi Akhiri Kunjungan" : "Akhiri Kunjungan"}
        </Button>
      </main>
    );
  }

  if (!quiz || quiz.questions.length === 0) {
    return (
      <div className="flex-1 flex flex-col justify-center items-center bg-background p-6 min-h-[60vh]">
        <p className="font-inter text-sm text-on-surface-variant">Soal kuis tidak tersedia.</p>
      </div>
    );
  }

  const questions = quiz.questions;
  const currentQ = questions[currentIndex];
  const progressPercent = ((currentIndex + 1) / questions.length) * 100;
  const selectedOption = answers[currentQ.id];

  return (
    <div className="flex flex-col min-h-dvh bg-background">
      {/* Header */}
      <header className="bg-primary-container text-on-primary sticky top-0 z-40 transition-all duration-300">
        <div className="flex items-center justify-between px-edge-margin min-h-14 max-w-xl mx-auto">
          <button
            onClick={() => setShowExitModal(true)}
            aria-label="Tutup kuis"
            className="size-11 shrink-0 flex items-center justify-center rounded-full active:scale-95 transition-transform"
          >
            <X className="w-6 h-6 text-on-primary" />
          </button>
          <h1 className="font-plus-jakarta-sans text-lg font-bold text-on-primary">Kuis Akhir</h1>
          <div className="bg-white/20 px-3 py-1 rounded-full">
            <span className="text-[10px] font-bold tracking-wider text-on-primary">POST-TEST</span>
          </div>
        </div>
        <div className="pb-3 px-edge-margin text-center">
          <p className="text-on-primary/70 text-sm font-medium">Seberapa banyak yang kamu pelajari hari ini?</p>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-5">
        <AnimatePresence mode="wait">
          {phase === "quiz" ? (
            <motion.div
              key="quiz-phase"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="mx-auto mt-4 w-full max-w-xl space-y-4 px-edge-margin"
            >
              {/* Quiz Progress Header */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-plus-jakarta-sans text-xs font-bold text-on-surface-variant">
                  Soal {currentIndex + 1} dari {questions.length}
                </span>
                <div className="bg-secondary-container text-on-secondary-container px-3 py-1 rounded-full text-xs font-semibold">
                  {getExhibitBadge(currentQ.questionText)}
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary-container transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>

              {/* Question Card */}
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-outline-variant/30">
                <span className="inline-block bg-primary/10 text-primary px-3 py-1 rounded-full text-[10px] font-bold mb-3 uppercase tracking-widest">
                  Soal {currentIndex + 1}
                </span>
                <h2 className="font-plus-jakarta-sans text-lg font-bold text-on-surface leading-snug text-balance [overflow-wrap:anywhere]">
                  {currentQ.questionText}
                </h2>
              </div>

              {/* Options */}
              <div className="space-y-3">
                {(["A", "B", "C", "D"] as const).map((opt) => {
                  const optionText =
                    opt === "A"
                      ? currentQ.optionA
                      : opt === "B"
                      ? currentQ.optionB
                      : opt === "C"
                      ? currentQ.optionC
                      : currentQ.optionD;

                  return (
                    <QuizOption
                      key={opt}
                      label={opt}
                      text={optionText}
                      isSelected={selectedOption === opt}
                      onSelect={() => selectAnswer(currentQ.id, opt)}
                    />
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="results-phase"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="mx-auto mt-4 w-full max-w-xl space-y-4 px-edge-margin"
            >
              {/* Comparison Card */}
              <div className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-outline-variant/30 text-center overflow-hidden relative">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-secondary"></div>
                <h3 className="font-plus-jakarta-sans text-sm font-bold text-on-surface mb-6">
                  Perkembangan Pengetahuanmu 📈
                </h3>

                <div className="flex justify-around items-center mb-6">
                  <div className="flex flex-col items-center">
                    <span className="text-on-surface-variant font-plus-jakarta-sans text-xs font-bold mb-1">
                      Sebelum
                    </span>
                    <div className="text-3xl font-extrabold text-on-surface-variant/40">
                      {preTestScore ?? "–"}
                    </div>
                  </div>
                  <div className="flex flex-col items-center">
                    <TrendingUp className="text-secondary w-10 h-10 font-bold" />
                    <span className="text-secondary font-bold text-xs mt-1">
                      {knowledgeGain === null ? "–" : `+${knowledgeGain}%`}
                    </span>
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="text-on-surface-variant font-plus-jakarta-sans text-xs font-bold mb-1">
                      Sesudah
                    </span>
                    <div className="text-5xl font-extrabold text-primary">
                      {postTestScore}
                    </div>
                  </div>
                </div>

                {knowledgeGain !== null && knowledgeGain > 0 && (
                  <div className="bg-secondary-container/30 text-on-secondary-container px-4 py-3 rounded-xl inline-flex items-center gap-2">
                    <span className="text-xl">🚀</span>
                    <span className="font-bold text-xs">
                      Pengetahuanmu meningkat +{knowledgeGain} poin!
                    </span>
                  </div>
                )}
              </div>

              {/* Answer Summary */}
              <div className="space-y-4">
                <h4 className="font-plus-jakarta-sans text-sm font-bold text-on-surface px-1">
                  Ringkasan Jawaban
                </h4>
                {questions.map((q) => {
                  const userAns = answers[q.id];
                  const serverAns = submittedResult?.answers?.find((ans) => ans.questionId === q.id);
                  const correctAns = serverAns?.correctOption || CORRECT_OPTIONS_MAP[q.id] || "A";
                  const isCorrect = serverAns ? serverAns.isCorrect : (userAns === correctAns);

                  const correctText =
                    correctAns === "A"
                      ? q.optionA
                      : correctAns === "B"
                      ? q.optionB
                      : correctAns === "C"
                      ? q.optionC
                      : q.optionD;

                  return (
                    <div
                      key={q.id}
                      className="bg-white rounded-xl p-4 border border-outline-variant/30 flex gap-4 items-start shadow-sm"
                    >
                      <div
                        className={`mt-1 w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center ${
                          isCorrect ? "bg-secondary/10 text-secondary" : "bg-error/10 text-error"
                        }`}
                      >
                        {isCorrect ? (
                          <Check className="w-5 h-5 font-bold" />
                        ) : (
                          <X className="w-5 h-5 font-bold" />
                        )}
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-1">
                          <span className="font-plus-jakarta-sans text-xs font-bold text-on-surface-variant">
                            {getExhibitBadge(q.questionText)}
                          </span>
                        </div>
                        <p className="text-sm font-medium text-on-surface leading-snug line-clamp-2">
                          {q.questionText}
                        </p>
                        {!isCorrect && (
                          <p className="mt-2 text-xs text-secondary font-semibold">
                            Jawaban benar: {correctText}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Results CTA */}
              <button
                onClick={() => router.push(`${ROUTES.visitResult}?session_id=${activeSessionId}`)}
                className="w-full bg-primary-container text-on-primary py-4 rounded-full font-bold flex items-center justify-center gap-2 shadow-lg active:scale-95 transition-all text-sm"
              >
                Lihat Ringkasan Kunjungan 📊
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Fixed Navigation Bottom */}
      {phase === "quiz" && (
        <div className="sticky bottom-0 w-full bg-surface/95 backdrop-blur-md px-edge-margin pt-3 pb-visitor-safe border-t border-outline-variant/30 z-30">
          {(finishError || quizError) && (
            <p role="alert" className="mx-auto mb-2 max-w-lg text-sm text-error">
              {finishError || quizError} Pilih Selesai untuk mencoba lagi.
            </p>
          )}
          <div className="mx-auto flex w-full max-w-lg gap-2 sm:gap-4">
            <button
              onClick={prevQuestion}
              disabled={currentIndex === 0}
              className={`flex-1 min-h-12 min-w-0 px-3 rounded-full font-bold transition-all text-sm ${
                currentIndex === 0
                  ? "bg-surface-container-highest text-on-surface-variant/40 cursor-not-allowed"
                  : "bg-surface-container-high text-on-surface active:scale-95"
              }`}
            >
              Kembali
            </button>
            <button
              onClick={handleNextStep}
              disabled={!selectedOption}
              className={`flex-[1.5] min-h-12 min-w-0 px-3 rounded-full font-bold transition-all shadow-md flex items-center justify-center gap-2 text-sm ${
                !selectedOption
                  ? "bg-primary-container/40 text-on-primary/60 cursor-not-allowed"
                  : "bg-primary-container text-on-primary active:scale-95"
              }`}
            >
              {currentIndex === questions.length - 1 ? "Selesai" : "Selanjutnya"}
              <ArrowRightIcon />
            </button>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      <AnimatePresence>
        {showExitModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-edge-margin">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowExitModal(false)}
            />

            {/* Dialog Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1.05 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative bg-white rounded-2xl p-8 w-full max-w-[340px] text-center shadow-2xl z-10"
            >
              <div className="w-20 h-20 bg-error/10 text-error rounded-full flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-10 h-10 text-error" />
              </div>
              <h3 className="font-plus-jakarta-sans text-lg font-bold text-on-surface mb-3">
                Batalkan Kuis?
              </h3>
              <p className="text-on-surface-variant text-sm leading-relaxed mb-8">
                Progres kuis kamu tidak akan tersimpan jika kamu keluar sekarang.
              </p>
              <div className="flex flex-col gap-3">
                <button
                  onClick={() => router.push(ROUTES.home)}
                  className="w-full bg-error text-on-error py-4 rounded-full font-bold active:scale-95 transition-all text-sm"
                >
                  Ya, Keluar Saja
                </button>
                <button
                  onClick={() => setShowExitModal(false)}
                  className="w-full bg-surface-container-highest text-on-surface py-4 rounded-full font-bold active:scale-95 transition-all text-sm"
                >
                  Lanjutkan Kuis
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Komponen SVG Panah ke Kanan Sederhana untuk Tombol Navigasi
function ArrowRightIcon() {
  return (
    <svg
      className="w-4 h-4 text-current"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3"></path>
    </svg>
  );
}
