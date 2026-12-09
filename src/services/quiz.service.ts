import { apiRequest } from "./api";
import { API } from "@/constants/api-endpoints";
import type { Quiz, QuizSubmitPayload, QuizAttemptResult, QuizResultComparison, RetentionScheduleDetail, RetentionStatus, QuizAttemptAnswer } from "@/types/quiz.types";
import type { ApiResult } from "@/types/api.types";

type RetentionScheduleResponse = Pick<RetentionScheduleDetail, "id" | "sessionId" | "quizType" | "status" | "scheduledAt">
  & Partial<Pick<RetentionScheduleDetail, "sentAt" | "completedAt" | "token" | "score">>;

export async function fetchQuiz(
  type: string,
  sessionId: string | number
): Promise<ApiResult<Quiz>> {
  // GET /quizzes/fetch?type={type}&session_id={sessionId}
  // Catatan: Sesuai quizzes.validator.js backend, query param menggunakan sessionId (camelCase)
  return apiRequest<Quiz>(`${API.quizzes.fetch}?type=${type}&sessionId=${sessionId}`);
}

export async function submitQuiz(
  payload: QuizSubmitPayload
): Promise<ApiResult<QuizAttemptResult>> {
  // POST /quizzes/submit
  return apiRequest<QuizAttemptResult>(API.quizzes.submit, {
    method: "POST",
    body: {
      sessionId: payload.sessionId,
      quizId: payload.quizId,
      answers: payload.answers.map((ans) => ({
        questionId: ans.questionId,
        chosenOption: ans.chosenOption,
      })),
    },
  });
}

export async function getQuizResult(
  sessionId: string | number
): Promise<ApiResult<QuizResultComparison>> {
  // GET /quizzes/result/{sessionId}
  return apiRequest<QuizResultComparison>(API.quizzes.result(sessionId.toString()));
}

export async function getRetentionStatus(): Promise<ApiResult<RetentionStatus>> {
  const res = await apiRequest<RetentionScheduleResponse[]>(API.quizzes.retentionStatus);
  if (!res.success) {
    return res;
  }

  const schedules = (res.data ?? []).map((schedule): RetentionScheduleDetail => {
    const sentTime = schedule.sentAt ? Date.parse(schedule.sentAt) : NaN;
    return {
      ...schedule,
      sentAt: schedule.sentAt ?? null,
      completedAt: schedule.completedAt ?? null,
      expiresAt: Number.isFinite(sentTime) ? new Date(sentTime + 24 * 60 * 60 * 1000).toISOString() : null,
      token: schedule.token?.trim() || null,
      score: schedule.score ?? null,
    };
  });
  const newestFirst = [...schedules].sort((a, b) =>
    Date.parse(b.scheduledAt) - Date.parse(a.scheduledAt) || b.id - a.id
  );

  return {
    success: true,
    data: {
      h7: newestFirst.find((schedule) => schedule.quizType === "RETENTION_1W") ?? null,
      h30: newestFirst.find((schedule) => schedule.quizType === "RETENTION_1M") ?? null,
      schedules,
    },
  };
}

export async function fetchRetentionQuiz(token: string): Promise<ApiResult<Quiz>> {
  // GET /retention/quiz/{token}
  return apiRequest<Quiz>(API.retention.quiz(token), { isPublic: true });
}

interface RetentionSubmitResponse {
  attempt: Pick<QuizAttemptResult, "correctAnswers" | "totalQuestions" | "finalScore">;
  answers: (QuizAttemptAnswer & { correctOption: string })[];
}

export async function submitRetentionQuiz(
  token: string,
  answers: { questionId: number; chosenOption: string }[]
): Promise<ApiResult<RetentionSubmitResponse>> {
  // POST /retention/submit/{token}
  return apiRequest<RetentionSubmitResponse>(API.retention.submit(token), {
    method: "POST",
    body: { answers },
    isPublic: true,
  });
}

