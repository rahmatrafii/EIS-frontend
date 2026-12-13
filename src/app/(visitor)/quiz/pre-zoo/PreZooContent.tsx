"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";

import { useSession } from "@/hooks/useSession";
import { useQuiz } from "@/hooks/useQuiz";
import { getQuizResult } from "@/services/quiz.service";
import { ROUTES } from "@/constants/routes";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import styles from "./pre-zoo.module.css";

const choiceKeys = ["A", "B", "C", "D"] as const;

export function PreZooContent() {
  const router = useRouter();
  const { initializeSession, isLoading: isSessionLoading, error: sessionError } = useSession();
  const {
    quiz,
    currentIndex,
    currentQuestion,
    answers,
    isLoading: isQuizLoading,
    isSubmitting,
    error: quizError,
    submittedResult,
    loadQuiz,
    selectAnswer,
    nextQuestion,
    prevQuestion,
    submitAnswers,
    reset,
  } = useQuiz("PRE_ZOO");

  const [activeSessionId, setActiveSessionId] = useState<number | null>(null);
  const [phase, setPhase] = useState<"quiz" | "result">("quiz");
  const [direction, setDirection] = useState<"forward" | "backward" | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const prepareQuiz = useCallback(async () => {
    try {
      const sessionId = await initializeSession({ createIfMissing: true });
      if (!sessionId) return;

      const result = await getQuizResult(sessionId);
      if (!result.success) {
        setVerificationError(result.error.message || "Gagal memeriksa status kuis awal.");
      } else if (result.data.hasPreZoo) {
        router.replace(ROUTES.home);
      } else {
        setActiveSessionId(sessionId);
        await loadQuiz(sessionId);
      }
    } catch (err) {
      console.error("Initial load error:", err);
      setVerificationError("Gagal menyiapkan kuis awal.");
    } finally {
      setIsVerifying(false);
    }
  }, [initializeSession, loadQuiz, router]);

  useEffect(() => {
    const timer = setTimeout(prepareQuiz, 0);
    return () => clearTimeout(timer);
  }, [prepareQuiz]);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusOnChange = useRef(false);
  const submitErrorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (focusOnChange.current && headingRef.current) {
      headingRef.current.focus();
      focusOnChange.current = false;
    }
  }, [currentIndex, phase]);

  const loadError = sessionError || verificationError || (!quiz ? quizError : null);
  const submitError = quiz && phase === "quiz" ? quizError : null;
  const isLoading = isSessionLoading || isQuizLoading || isVerifying;

  useEffect(() => {
    if (submitError) submitErrorRef.current?.focus();
  }, [submitError]);

  // Handler interaksi tombol "Selanjutnya / Selesai"
  async function handleNextStep() {
    if (!currentQuestion || !activeSessionId || isSubmitting) return;

    const hasSelected = answers[currentQuestion.id] !== undefined;
    if (!hasSelected) return;

    const isLastQuestion = quiz && currentIndex === quiz.questions.length - 1;

    if (isLastQuestion) {
      const result = await submitAnswers(activeSessionId);
      if (result) {
        focusOnChange.current = true;
        setPhase("result");
      }
    } else {
      focusOnChange.current = true;
      setDirection("forward");
      nextQuestion();
    }
  }

  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const totalQuestions = quiz?.questions.length ?? 0;
  const currentStep = currentIndex + 1;
  const isLastQuestion = currentStep === totalQuestions;

  return (
    <main lang="id" className={cn(styles.page, "flex flex-1 px-4 pt-5 pb-visitor-safe sm:px-8 sm:pt-10")}>
      <div className="mx-auto w-full min-w-0 max-w-[45rem] space-y-4 sm:space-y-5">
        <header className={styles.header}>
          <div className={styles.headerTitle}>
            <h1 ref={phase === "result" ? headingRef : undefined} tabIndex={phase === "result" ? -1 : undefined}>
              {phase === "quiz" ? "Kuis awal" : "Hasil kuis awal"}
            </h1>
            {phase === "quiz" && (
              <p>Sebelum kunjungan</p>
            )}
          </div>
          <div className={styles.habitat} aria-hidden="true">
            <Image
              src="/images/welcome/rainforest.webp"
              alt=""
              fill
              unoptimized
              loading="eager"
              fetchPriority="high"
              className={styles.forest}
            />
            <Image src="/images/welcome/frog.webp" alt="" width={210} height={154} sizes="112px" className={styles.frog} />
          </div>
          {phase === "quiz" && !isSubmitting && (
            <Link className={styles.exit} href={ROUTES.home} aria-label="Tutup kuis">
              <X aria-hidden="true" className="size-5" />
            </Link>
          )}
          {phase === "quiz" && !loadError && (isLoading || totalQuestions > 0) && (
            <div className={styles.headerDetail}>
              {isLoading ? (
                <div aria-hidden="true" className={styles.progressPlaceholder} />
              ) : (
                <>
                  <p className="mb-2 text-sm font-semibold">
                    Soal {currentStep} dari {totalQuestions}
                  </p>
                  <progress className="sr-only" aria-label="Progres kuis" max={totalQuestions} value={currentStep} />
                  <div className={styles.progressTrack} aria-hidden="true">
                    <div className={styles.progressFill} style={{ scale: `${currentStep / totalQuestions} 1` }} />
                  </div>
                </>
              )}
            </div>
          )}
          {phase === "result" && submittedResult && (
            <div className={cn(styles.headerDetail, styles.resultDetails)}>
              <p className={styles.score}>
                <strong>{submittedResult.correctAnswers}<span> / {submittedResult.totalQuestions}</span></strong>
                jawaban benar
              </p>
              <Link href={ROUTES.home} className={cn(styles.action, styles.primary, "w-full px-4 sm:w-auto")}>
                Mulai Jelajahi Kebun Binatang
                <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </div>
          )}
        </header>

        {isLoading || loadError || !quiz || !currentQuestion ? (
          <section className={cn(styles.panel, styles.state, "p-5 sm:p-7")}>
            {isLoading ? (
              <p role="status" className="text-sm text-[var(--quiz-muted)]">Menyiapkan kuis…</p>
            ) : (
              <>
                <h2 className="font-plus-jakarta-sans text-xl font-bold">
                  {loadError ? "Kuis belum bisa dimuat" : "Soal kuis belum tersedia"}
                </h2>
                {loadError && <p role="alert" className="mt-2 text-sm text-error">{loadError}</p>}
                {loadError && (
                  <Button
                    type="button"
                    onClick={() => {
                      reset();
                      setDirection(null);
                      setVerificationError(null);
                      setIsVerifying(true);
                      void prepareQuiz();
                    }}
                    className={cn(styles.action, styles.primary, "mt-4")}
                  >
                    Muat ulang kuis
                  </Button>
                )}
              </>
            )}
          </section>
        ) : phase === "quiz" ? (
          <form
            className={cn(styles.panel, styles.quizForm)}
            onSubmit={(event) => {
              event.preventDefault();
              void handleNextStep();
            }}
          >
            <fieldset
              key={currentQuestion.id}
              disabled={isSubmitting}
              data-direction={direction ?? undefined}
              className={cn(styles.question, "min-w-0 p-4 sm:p-7")}
            >
              <legend className="sr-only">{currentQuestion.questionText}</legend>
              <h2 ref={headingRef} tabIndex={-1} className="font-plus-jakarta-sans text-[1.375rem] leading-[1.35] font-bold tracking-tight text-balance [overflow-wrap:anywhere] sm:text-[1.75rem]">
                {currentQuestion.questionText}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--quiz-muted)]">Pilih satu jawaban.</p>

              <div className="mt-4 grid gap-2.5 sm:mt-5">
                {choiceKeys.map((choice) => {
                  const isSelected = selectedOption === choice;
                  const inputId = `pre-quiz-${currentQuestion.id}-${choice}`;

                  return (
                    <label
                      key={choice}
                      htmlFor={inputId}
                      className={styles.answer}
                      data-selected={isSelected}
                    >
                      <span aria-hidden="true" className={styles.optionKey}>
                        {choice}
                      </span>
                      <span className="min-w-0 text-sm leading-relaxed font-medium [overflow-wrap:anywhere] sm:text-base">
                        {currentQuestion[`option${choice}`]}
                      </span>
                      <input
                        id={inputId}
                        type="radio"
                        name="pre-visit-answer"
                        value={choice}
                        checked={isSelected}
                        onChange={() => selectAnswer(currentQuestion.id, choice)}
                        className="size-4"
                      />
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {submitError && (
              <div
                className="mx-4 mb-3 rounded-xl border border-error/35 bg-error-container/35 p-3 text-sm leading-relaxed text-on-error-container sm:mx-7"
                role="alert"
                tabIndex={-1}
                ref={submitErrorRef}
              >
                <p className="font-semibold">Pengiriman jawaban belum terkonfirmasi.</p>
                <p>{submitError} Pilihan Anda masih tersimpan di kuis ini.</p>
              </div>
            )}
            <footer className={cn(styles.actions, "border-t border-[var(--quiz-line)] p-4 sm:px-7")}>
              {currentIndex > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isSubmitting}
                  onClick={() => {
                    focusOnChange.current = true;
                    setDirection("backward");
                    prevQuestion();
                  }}
                  className={cn(styles.action, styles.secondary, "px-3")}
                >
                  Kembali
                </Button>
              )}
              <Button
                type="submit"
                disabled={!selectedOption || isSubmitting}
                className={cn(
                  styles.action,
                  styles.primary,
                  "px-3 sm:px-5",
                )}
              >
                {isSubmitting ? "Mengirim…" : isLastQuestion ? (submitError ? "Coba kirim lagi" : "Selesai & Lihat Hasil") : "Selanjutnya"}
                {!isSubmitting && !submitError && <ArrowRight aria-hidden="true" className="size-4 shrink-0" />}
              </Button>
              {isSubmitting && <span className="sr-only" role="status">Mengirim jawaban kuis.</span>}
            </footer>
          </form>
        ) : (
          <section className={cn(styles.panel, styles.review, "p-4 sm:p-7")} aria-labelledby="pre-quiz-review">
            <h2 id="pre-quiz-review" className="font-plus-jakarta-sans text-xl font-bold tracking-tight">Ringkasan jawaban</h2>
            <ol className="mt-4 divide-y divide-[var(--quiz-line)] border-y border-[var(--quiz-line)]">
              {quiz.questions.map((question, index) => {
                const answer = submittedResult?.answers?.find((entry) => entry.questionId === question.id);
                const choice = answer?.chosenOption ?? answers[question.id];
                const correct = answer?.correctOption;

                return (
                  <li key={question.id} className="flex min-w-0 gap-3 py-4">
                    <span className={styles.reviewNumber} aria-hidden="true">{index + 1}.</span>
                    <div className="min-w-0 flex-1 space-y-1.5 [overflow-wrap:anywhere]">
                      <h3 className="text-sm leading-snug font-semibold sm:text-base">{question.questionText}</h3>
                      <p className="text-sm leading-relaxed text-[var(--quiz-muted)]">Jawaban Anda: <span className="font-medium text-[var(--quiz-ink)]">{choice ? question[`option${choice}`] : "Belum dijawab"}</span></p>
                      {answer && (
                        <p className={cn(styles.reviewStatus, answer.isCorrect ? styles.correct : styles.incorrect)}>
                          {answer.isCorrect
                            ? <Check aria-hidden="true" className="size-4 shrink-0" />
                            : <X aria-hidden="true" className="size-4 shrink-0" />}
                          {answer.isCorrect ? "Benar" : "Kurang tepat"}
                        </p>
                      )}
                      {answer && !answer.isCorrect && correct && (
                        <p className="text-sm leading-relaxed text-[var(--quiz-green)]"><span className="font-semibold">Kunci jawaban</span> {question[`option${correct}`]}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}
      </div>
    </main>
  );
}
