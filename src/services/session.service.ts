import { apiRequest } from "./api";
import { API } from "@/constants/api-endpoints";
import type { VisitSession } from "@/types/session.types";
import type { ApiResult } from "@/types/api.types";

interface SessionResponse extends Omit<VisitSession, "eisScore" | "checkOutAt"> {
  checkOutAt?: string | null;
  eisScore?: { finalEisScore: number; totalExhibitsVisited: number } | null;
  quizAttempts?: { finalScore: number; quiz?: { quizType: string } }[];
}

function mapSession(s: SessionResponse): VisitSession {
  const preAttempt = s.quizAttempts?.find((q) => q.quiz?.quizType === "PRE_ZOO");
  const postAttempt = s.quizAttempts?.find((q) => q.quiz?.quizType === "POST_ZOO");
  return {
    id: s.id,
    userId: s.userId,
    visitDate: s.visitDate,
    checkInAt: s.checkInAt,
    checkOutAt: s.checkOutAt ?? null,
    isCompleted: s.isCompleted,
    eisScore: s.eisScore?.finalEisScore ?? null,
    preScore: preAttempt ? preAttempt.finalScore : null,
    postScore: postAttempt ? postAttempt.finalScore : null,
    totalExhibitsVisited: s.eisScore?.totalExhibitsVisited ?? null,
  };
}

export async function startSession(): Promise<ApiResult<VisitSession>> {
  const res = await apiRequest<SessionResponse>(API.sessions.start, {
    method: "POST",
  });
  if (!res.success) return res;
  return {
    success: true,
    data: mapSession(res.data),
  };
}

export const SESSION_PAGE_SIZE = 20;

export async function getSessionHistory(page: number, signal?: AbortSignal) {
  const res = await apiRequest<{ items: SessionResponse[]; page: number; totalCount: number }>(
    `${API.sessions.history}?page=${page}`, { signal }
  );
  if (!res.success) return res;
  return {
    success: true as const,
    data: { ...res.data, items: res.data.items.map(mapSession) },
  };
}

export async function getCurrentSessions(signal?: AbortSignal) {
  const res = await apiRequest<{ activeSession: SessionResponse | null; latestCompletedSession: SessionResponse | null }>(
    API.sessions.current, { signal }
  );
  if (!res.success) return res;
  const { activeSession, latestCompletedSession } = res.data;
  return {
    success: true as const,
    data: {
      activeSession: activeSession ? mapSession(activeSession) : null,
      latestCompletedSession: latestCompletedSession ? mapSession(latestCompletedSession) : null,
    },
  };
}

export async function endSession(sessionId: number): Promise<ApiResult<VisitSession>> {
  const res = await apiRequest<SessionResponse>(API.sessions.end, {
    method: "POST",
    body: { session_id: sessionId },
  });
  if (!res.success) return res;
  return {
    success: true,
    data: mapSession(res.data),
  };
}


