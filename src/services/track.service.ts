// src/services/track.service.ts
import { apiRequest } from "./api";
import { API } from "@/constants/api-endpoints";
import type {
  CheckinResult,
  InteractPayload,
  LabLogPayload,
  CheckoutPayload,
  VisitorLabGame,
} from "@/types/tracking.types";
import type { ApiResult } from "@/types/api.types";

export async function checkinExhibit(
  payload: { qrCodeIdentifier: string; sessionId: number }
): Promise<ApiResult<CheckinResult>> {
  return apiRequest<CheckinResult>(API.track.checkin, {
    method: "POST",
    body: {
      sessionId: payload.sessionId,
      qrCodeIdentifier: payload.qrCodeIdentifier,
    },
  });
}

export async function recordInteraction(
  payload: InteractPayload
): Promise<ApiResult<{ success: boolean }>> {
  return apiRequest<{ success: boolean }>(API.track.interact, {
    method: "PATCH",
    body: payload,
  });
}

export async function submitLabLog(
  payload: LabLogPayload
): Promise<ApiResult<{ id: number; scoreAchieved: number }>> {
  return apiRequest<{ id: number; scoreAchieved: number }>(API.track.labLog, {
    method: "POST",
    body: payload,
  });
}

export async function checkoutExhibit(
  payload: CheckoutPayload
): Promise<ApiResult<{ success: boolean }>> {
  return apiRequest<{ success: boolean }>(API.track.checkout, {
    method: "POST",
    body: payload,
  });
}

export async function getVisitorLabGames(
  exhibitId: number,
  signal?: AbortSignal,
): Promise<ApiResult<VisitorLabGame[]>> {
  return apiRequest<VisitorLabGame[]>(`${API.track.labGames}?exhibit_id=${exhibitId}`, { signal });
}
