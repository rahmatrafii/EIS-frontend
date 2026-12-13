"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, TriangleAlert, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { VisitorConfirmDialog } from "@/components/visitor/VisitorConfirmDialog";
import { VisitScoreComparison } from "@/components/visitor/VisitScoreComparison";
import { ROUTES } from "@/constants/routes";
import { useSession } from "@/hooks/useSession";
import { useQuiz } from "@/hooks/useQuiz";
import { cn } from "@/lib/cn";
import { clearActiveSessionId } from "@/lib/token";
import { endSession } from "@/services/session.service";
import { getQuizResult } from "@/services/quiz.service";
import type { QuizResultComparison } from "@/types/quiz.types";

import styles from "../pre-zoo/pre-zoo.module.css";

const choices = ["A", "B", "C", "D"] as const;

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
  const [direction, setDirection] = useState<"forward" | "backward" | null>(null);
  const [phase, setPhase] = useState<"quiz" | "result">("quiz");
  const [showExitModal, setShowExitModal] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<QuizResultComparison | null>(null);
  const finishingRef = useRef(false);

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

  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusOnChange = useRef(false);
  const submitErrorRef = useRef<HTMLDivElement>(null);
  const isLoading = isSessionLoading || isQuizLoading || isVerifying;
  const loadError = sessionError || (!quiz ? quizError : null);
  const submitError = quiz && phase === "quiz" ? quizError : null;
  const hasSavedAnswers = !!(submittedResult || comparison?.hasPostZoo);
  const selected = currentQuestion ? answers[currentQuestion.id] : undefined;
  const total = quiz?.questions.length ?? 0;
  const step = currentIndex + 1;
  const hasQuestion = phase === "quiz" && !hasSavedAnswers && !!currentQuestion;
  const heading = phase === "result" ? "Hasil kuis akhir" : "Kuis akhir";
  const resultHref = `${ROUTES.visitResult}?session_id=${activeSessionId}`;

  useEffect(() => {
    if (focusOnChange.current && headingRef.current) {
      headingRef.current.focus();
      focusOnChange.current = false;
    }
  }, [currentIndex, phase]);

  useEffect(() => {
    if (!isFinishing && (submitError || finishError)) submitErrorRef.current?.focus();
  }, [submitError, finishError, isFinishing]);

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

      focusOnChange.current = true;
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

  function navigateQuestion(nextDirection: "forward" | "backward") {
    focusOnChange.current = true;
    setDirection(nextDirection);
    if (nextDirection === "forward") nextQuestion();
    else prevQuestion();
  }

  return (
    <main lang="id" className={cn(styles.page, "flex flex-1 px-4 pt-5 pb-visitor-safe sm:px-8 sm:pt-9")}>
      <div className="mx-auto w-full min-w-0 max-w-[45rem] space-y-4 sm:space-y-5">
        <header className={styles.header}>
          <div className={styles.headerTitle}>
            <h1 ref={phase === "result" ? headingRef : undefined} tabIndex={phase === "result" ? -1 : undefined}>
              {heading}
            </h1>
            {phase === "quiz" && <p>Setelah menjelajah</p>}
          </div>
          <div className={styles.habitat} aria-hidden="true">
            <Image src="/images/welcome/rainforest.webp" alt="" fill unoptimized className={styles.forest} />
            <Image src="/images/welcome/macaw.webp" alt="" width={140} height={186} sizes="112px" className={cn(styles.frog, "max-h-[95%] object-contain object-bottom")} />
          </div>
          {hasQuestion && !isFinishing && (
            <button type="button" className={styles.exit} aria-label="Tutup kuis" aria-haspopup="dialog" onClick={() => setShowExitModal(true)}>
              <X aria-hidden="true" size={20} />
            </button>
          )}
          {(isLoading || hasQuestion) && (
            <div className={styles.headerDetail}>
              {isLoading ? <div className={styles.progressPlaceholder} aria-hidden="true" /> : (
                <>
                  <p className="mb-2 text-sm font-semibold">Soal {step} dari {total}</p>
                  <progress className="sr-only" aria-label="Progres kuis" max={total} value={step} />
                  <div className={styles.progressTrack} aria-hidden="true">
                    <div className={styles.progressFill} style={{ scale: `${step / total} 1` }} />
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
              <Link href={resultHref} className={cn(styles.action, styles.primary, "w-full px-4 sm:w-auto")}>
                Lihat hasil kunjungan <ArrowRight aria-hidden="true" size={17} />
              </Link>
            </div>
          )}
        </header>

        {isLoading ? (
          <section className={cn(styles.panel, styles.state, "p-5 sm:p-7")}>
            <p role="status" className="text-sm text-[var(--quiz-muted)]">Menyiapkan kuis…</p>
          </section>
        ) : phase === "result" ? (
          <>
            <VisitScoreComparison
              before={comparison?.hasPreZoo === false ? null : comparison?.preZooScore ?? null}
              after={comparison?.postZooScore ?? submittedResult?.finalScore ?? null}
            />
            {quiz && (
              <section className={cn(styles.panel, styles.review, "p-4 sm:p-7")} aria-labelledby="post-quiz-review">
                <h2 id="post-quiz-review" className="font-plus-jakarta-sans text-xl font-bold tracking-tight">Ringkasan jawaban</h2>
                <ol className="mt-3 divide-y divide-[var(--quiz-line)]">
                  {quiz.questions.map((question, index) => {
                    const answer = submittedResult?.answers?.find(entry => entry.questionId === question.id);
                    const chosen = answer?.chosenOption ?? answers[question.id];
                    return (
                      <li key={question.id} className="flex min-w-0 gap-3 py-3">
                        <span className={styles.reviewNumber} aria-hidden="true">{index + 1}.</span>
                        <div className="min-w-0 space-y-1 [overflow-wrap:anywhere]">
                          <h3 className="text-sm font-semibold sm:text-base">{question.questionText}</h3>
                          {chosen && <p className="text-sm text-[var(--quiz-muted)]">Jawabanmu: {question[`option${chosen}`]}</p>}
                          {answer && (
                            <p className={cn(styles.reviewStatus, answer.isCorrect ? styles.correct : styles.incorrect)}>
                              {answer.isCorrect ? <Check aria-hidden="true" size={16} /> : <X aria-hidden="true" size={16} />}
                              {answer.isCorrect ? "Benar" : "Kurang tepat"}
                            </p>
                          )}
                          {answer && !answer.isCorrect && answer.correctOption && (
                            <p className="text-sm text-[var(--quiz-green)]">
                              <strong>Kunci jawaban</strong> {question[`option${answer.correctOption}`]}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            )}
          </>
        ) : hasSavedAnswers ? (
          <section className={cn(styles.panel, styles.state, "space-y-3 p-5 sm:p-7")}>
            <h2 className="font-plus-jakarta-sans text-xl font-bold">Jawaban kuis akhir sudah tersimpan</h2>
            {finishError
              ? <div ref={submitErrorRef} role="alert" tabIndex={-1} className="text-sm text-error">{finishError}</div>
              : <p className="text-sm text-[var(--quiz-muted)]">Akhiri kunjungan untuk melihat ringkasannya.</p>}
            <Button type="button" className={cn(styles.action, styles.primary, "px-4")} onClick={handleFinishVisit} disabled={isFinishing}>
              {isFinishing ? "Menyelesaikan…" : finishError ? "Coba akhiri kunjungan lagi" : "Akhiri kunjungan"}
            </Button>
            {isFinishing && <p className="sr-only" role="status">Menyelesaikan kunjungan.</p>}
          </section>
        ) : loadError || !currentQuestion ? (
          <section className={cn(styles.panel, styles.state, "space-y-3 p-5 sm:p-7")}>
            <h2 className="font-plus-jakarta-sans text-xl font-bold">
              {loadError ? "Kuis belum bisa dimuat" : activeSessionId ? "Soal kuis belum tersedia" : "Belum ada kunjungan aktif"}
            </h2>
            {loadError && <p role="alert" className="text-sm text-error">{loadError}</p>}
            <div className="flex flex-wrap gap-2">
              {loadError && (
                <Button type="button" className={cn(styles.action, styles.primary, "px-4")} onClick={() => {
                  setIsVerifying(true);
                  void loadVisitQuiz();
                }}>Muat ulang kuis</Button>
              )}
              <Link href={ROUTES.home} className={cn(styles.action, loadError ? styles.secondary : styles.primary, "px-4")}>
                Kembali ke beranda
              </Link>
            </div>
          </section>
        ) : (
          <form className={cn(styles.panel, styles.quizForm)} onSubmit={event => {
            event.preventDefault();
            if (!selected || isFinishing) return;
            if (step === total) void handleFinishVisit();
            else navigateQuestion("forward");
          }}>
            <fieldset key={currentQuestion.id} aria-labelledby="post-quiz-question" disabled={isFinishing} data-direction={direction ?? undefined} className={cn(styles.question, "min-w-0 p-4 sm:p-7")}>
              <h2 id="post-quiz-question" tabIndex={-1} ref={headingRef} className="font-plus-jakarta-sans text-[1.375rem] leading-[1.35] font-bold tracking-tight text-balance [overflow-wrap:anywhere] sm:text-[1.75rem]">
                {currentQuestion.questionText}
              </h2>
              <p className="mt-1.5 text-sm text-[var(--quiz-muted)]">Pilih satu jawaban.</p>
              <div className="mt-4 grid gap-2.5 sm:mt-5">
                {choices.map(choice => (
                  <label key={choice} className={styles.answer} data-selected={choice === selected}>
                    <span aria-hidden="true" className={styles.optionKey}>{choice}</span>
                    <span className="min-w-0 text-sm leading-relaxed font-medium [overflow-wrap:anywhere] sm:text-base">{currentQuestion[`option${choice}`]}</span>
                    <input className="size-4" type="radio" name="post-visit-answer" value={choice} checked={choice === selected} onChange={() => selectAnswer(currentQuestion.id, choice)} />
                  </label>
                ))}
              </div>
            </fieldset>
            {submitError && (
              <div className="mx-4 mb-3 rounded-xl border border-error/35 bg-error-container/35 p-3 text-sm leading-relaxed text-on-error-container sm:mx-7" ref={submitErrorRef} role="alert" tabIndex={-1}>
                <p className="font-semibold">Pengiriman jawaban belum terkonfirmasi.</p>
                <p>{submitError} Pilihanmu masih tersimpan di kuis ini.</p>
              </div>
            )}
            <footer className={cn(styles.actions, "border-t border-[var(--quiz-line)] p-4 sm:px-7")}>
              {step > 1 && (
                <Button type="button" variant="ghost" className={cn(styles.action, styles.secondary, "px-3")} disabled={isFinishing} onClick={() => navigateQuestion("backward")}>
                  Kembali
                </Button>
              )}
              <Button type="submit" disabled={!selected || isFinishing} className={cn(styles.action, styles.primary, "px-3 sm:px-5")}>
                {isFinishing ? "Menyimpan…" : step < total ? "Selanjutnya" : submitError ? "Coba kirim lagi" : "Selesai & lihat hasil"}
                {!isFinishing && <ArrowRight aria-hidden="true" size={17} className="shrink-0" />}
              </Button>
              {isFinishing && <span className="sr-only" role="status">Menyimpan jawaban kuis dan mengakhiri kunjungan.</span>}
            </footer>
          </form>
        )}
      </div>

      <VisitorConfirmDialog
        isOpen={showExitModal}
        title="Keluar dari kuis akhir?"
        description="Pilihan jawaban yang belum dikirim akan hilang."
        icon={TriangleAlert}
        cancelLabel="Lanjutkan kuis"
        confirmLabel="Keluar dari kuis"
        danger
        onClose={() => setShowExitModal(false)}
        onConfirm={() => router.push(ROUTES.home)}
      />
    </main>
  );
}
