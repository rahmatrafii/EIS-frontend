"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { MobileShell } from "@/components/layout/visitor/MobileShell";
import { VisitorOverview, VisitorOverviewState } from "@/components/visitor/VisitorOverview";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/cn";
import { getToken } from "@/lib/token";
import { getUserProfile } from "@/services/auth.service";
import { fetchRetentionQuiz, submitRetentionQuiz } from "@/services/quiz.service";
import type { Quiz, QuizAttemptAnswer, QuizAttemptResult } from "@/types/quiz.types";

import overview from "@/components/visitor/visitor-overview.module.css";
import visit from "@/components/visitor/visit.module.css";
import quizStyles from "@/app/(visitor)/quiz/pre-zoo/pre-zoo.module.css";

const options = ["A", "B", "C", "D"] as const;
type Choice = (typeof options)[number];
type Result = Pick<QuizAttemptResult, "correctAnswers" | "totalQuestions" | "finalScore"> & { corrections: QuizAttemptAnswer[] };

function unavailableTitle(code?: string) {
  if (code === "RETENTION_EXPIRED") return "Tautan kuis kedaluwarsa.";
  if (code === "RETENTION_ALREADY_DONE") return "Kuis ini sudah dikerjakan.";
  return null;
}

export function RetentionQuizContent({ token }: { token: string }) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<{ message: string; terminal: boolean } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, Choice>>({});
  const [result, setResult] = useState<Result | null>(null);
  const submitting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLParagraphElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchRetentionQuiz(token);
      if (response.success) setQuiz(response.data);
      else {
        const title = unavailableTitle(response.error.code);
        setError({ message: title ?? response.error.message, terminal: title !== null || response.error.statusCode === 404 });
      }
    } catch {
      setError({ message: "Kuis belum bisa dimuat. Silakan coba lagi.", terminal: false });
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void loadData();
      if (getToken()) {
        void getUserProfile(controller.signal).then(profile => {
          if (!controller.signal.aborted) setIsLoggedIn(profile.success);
        });
      }
    }, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadData]);

  const total = quiz?.questions.length ?? 0;
  const answered = quiz?.questions.filter(question => answers[question.id] !== undefined).length ?? 0;

  async function handleSubmit() {
    if (!quiz || !total || answered !== total || submitting.current) return;
    submitting.current = true;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const payload = quiz.questions.map(question => ({ questionId: question.id, chosenOption: answers[question.id] }));
      const response = await submitRetentionQuiz(token, payload);
      if (response.success) {
        setResult({ ...response.data.attempt, corrections: response.data.answers ?? [] });
      } else {
        const terminal = unavailableTitle(response.error.code);
        if (terminal) setError({ message: terminal, terminal: true });
        else setSubmitError(response.error.message || "Jawaban belum berhasil dikirim.");
      }
    } catch {
      setSubmitError("Jawaban belum berhasil dikirim. Silakan coba lagi.");
    } finally {
      submitting.current = false;
      setIsSubmitting(false);
    }
  }

  useEffect(() => {
    if (result) heading.current?.focus();
    else if (submitError) errorRef.current?.focus();
  }, [result, submitError]);

  const logoutDestination = isLoggedIn ? "/profile/retention-status" : ROUTES.welcome;
  const logoutLabel = isLoggedIn ? "Lihat status kuis lanjutan" : "Kembali ke beranda";
  const period = quiz?.quizType === "RETENTION_1W" ? "H+7" : "H+30";

  return (
    <MobileShell>
      <VisitorOverview title={result ? "Hasil kuis lanjutan" : "Kuis lanjutan"} headingRef={result ? heading : undefined}
        intro={quiz && !error && <p className={overview.muted}>Kuis {period} · {total} soal</p>}>
        {loading || error || !quiz || total === 0 ? (
          <VisitorOverviewState
            message={loading ? "Memuat kuis…" : error?.message ?? "Soal kuis belum tersedia."}
            error={!!error}
            onRetry={error && !error.terminal ? () => void loadData() : undefined}
          >
            {!loading && <Link className={visit.secondary} href={logoutDestination}>{logoutLabel}</Link>}
          </VisitorOverviewState>
        ) : result ? (
          <div className={cn(overview.stack, overview.enter)}>
            <section className={cn(overview.panel, overview.featured)} aria-label="Skor kuis lanjutan">
              <p className={overview.valueLabel}><strong className={overview.leadScore}>{result.finalScore}</strong> / 100</p>
              <p className={overview.muted}><Check aria-hidden="true" size={17} className="mr-1 inline" />
                {result.correctAnswers} dari {result.totalQuestions} jawaban benar
              </p>
            </section>
            <section className={overview.panel}>
              <h2>Ringkasan jawaban</h2>
              <ol className="mt-3 divide-y divide-[var(--visit-line)]">
                {quiz.questions.map(question => {
                  const answer = result.corrections.find(correction => correction.questionId === question.id);
                  const chosen = answer?.chosenOption ?? answers[question.id];
                  const correct = answer?.correctOption;
                  return (
                    <li key={question.id} className="space-y-1 py-3">
                      <h3>{question.questionText}</h3>
                      {chosen && <p className={overview.muted}>Jawabanmu: {question[`option${chosen}`]}</p>}
                      {answer && <p className={cn(overview.muted, "font-semibold", answer.isCorrect ? "text-primary" : "text-error")}>{answer.isCorrect ? "Benar" : "Kurang tepat"}</p>}
                      {answer && !answer.isCorrect && correct && options.includes(correct) && (
                        <p className={overview.muted}><strong>Kunci jawaban</strong> {question[`option${correct}`]}</p>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>
            <div className={overview.actions}>
              {isLoggedIn ? <Link href={ROUTES.profile} className={visit.primary}>Lihat profil <ArrowRight aria-hidden="true" size={16} /></Link> : (
                <>
                  <Link href={ROUTES.login} className={visit.primary}>Masuk ke akun <ArrowRight aria-hidden="true" size={16} /></Link>
                  <Link href={ROUTES.welcome} className={visit.secondary}>Kembali ke beranda</Link>
                </>
              )}
            </div>
          </div>
        ) : (
          <form className={cn(overview.stack, quizStyles.page)} onSubmit={event => { event.preventDefault(); void handleSubmit(); }}>
            {quiz.questions.map((question, index) => (
              <fieldset key={question.id} aria-labelledby={`retention-question-${question.id}`} disabled={isSubmitting}
                className={cn(overview.panel, overview.enter)}>
                <p className={cn(overview.muted, "mb-1 font-semibold")}>Soal {index + 1}</p>
                <h2 id={`retention-question-${question.id}`}>{question.questionText}</h2>
                <div className="mt-3 grid gap-2">
                  {options.filter(choice => !!question[`option${choice}`]).map(choice => (
                    <label key={choice} className={quizStyles.answer} data-selected={answers[question.id] === choice}>
                      <span aria-hidden="true" className={quizStyles.optionKey}>{choice}</span>
                      <span className="min-w-0 text-sm [overflow-wrap:anywhere] sm:text-base">{question[`option${choice}`]}</span>
                      <input type="radio" name={`retention-${question.id}`} value={choice}
                        checked={answers[question.id] === choice} onChange={() => setAnswers(previous => ({ ...previous, [question.id]: choice }))} />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            <footer className={overview.panel}>
              {submitError && (
                <p ref={errorRef} tabIndex={-1} role="alert" className="mb-3 text-sm text-error">{submitError} Pilihanmu masih tersimpan.</p>
              )}
              <label htmlFor="retention-progress" className={overview.muted}>{answered} dari {total} soal dijawab</label>
              <progress id="retention-progress" aria-label="Soal dijawab" value={answered} max={total} className="sr-only" />
              <div aria-hidden="true" className={cn(quizStyles.progressTrack, "my-2")}>
                <div className={quizStyles.progressFill} style={{ scale: `${answered / total} 1` }} />
              </div>
              <div className={overview.actions}>
                <button type="submit" disabled={answered < total || isSubmitting} className={visit.primary}>
                  {isSubmitting ? "Mengirim…" : submitError ? "Coba kirim lagi" : "Kirim jawaban"}
                  {isSubmitting ? <Loader2 aria-hidden="true" className="motion-safe:animate-spin" size={16} /> : <ArrowRight aria-hidden="true" size={16} />}
                </button>
                {isSubmitting && <span role="status" className="sr-only">Mengirim jawaban.</span>}
              </div>
            </footer>
          </form>
        )}
      </VisitorOverview>
    </MobileShell>
  );
}
