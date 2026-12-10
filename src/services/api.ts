// src/services/api.ts
import { API_BASE_URL } from "@/constants/env";
import { getToken } from "@/lib/token";
import { recoverVisitorSession } from "@/lib/visitor-session";
import type { ApiResult } from "@/types/api.types";

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  timeoutMs?: number;
  isPublic?: boolean; // jika true, tidak kirim Authorization header
};

interface ApiResponsePayload {
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
  data?: unknown;
}

function requestDeadline(timeoutMs: number, caller?: AbortSignal) {
  if (typeof AbortSignal.timeout === "function" && (!caller || typeof AbortSignal.any === "function")) {
    const deadline = AbortSignal.timeout(timeoutMs);
    return { signal: caller ? AbortSignal.any([caller, deadline]) : deadline };
  }

  const controller = new AbortController();
  const abortFromCaller = () => controller.abort(caller?.reason);
  if (caller?.aborted) abortFromCaller();
  else caller?.addEventListener("abort", abortFromCaller, { once: true });
  const timer = setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), timeoutMs);
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timer);
      caller?.removeEventListener("abort", abortFromCaller);
    },
  };
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResult<T>> {
  const { method = "GET", body, isPublic = false, signal, timeoutMs = method === "GET" ? 20_000 : 30_000 } = options;

  const headers: HeadersInit = {
    "Content-Type": "application/json",
  };

  const token = isPublic ? null : getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const request = requestDeadline(timeoutMs, signal);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: request.signal,
    });

    if (!isPublic && response.status === 401) {
      recoverVisitorSession(token);
    }

    // Cek jika response kosong
    const contentType = response.headers.get("content-type");
    let json: ApiResponsePayload = {};
    if (contentType && contentType.includes("application/json")) {
      json = await response.json() as ApiResponsePayload;
    }

    if (!response.ok) {
      return {
        success: false,
        error: {
          message: json.message ?? "Terjadi kesalahan pada server",
          statusCode: response.status,
          code: json.code,
          errors: json.errors,
        },
      };
    }

    return { success: true, data: (json.data ?? json) as T };
  } catch {
    if (request.signal.aborted) {
      const timedOut = request.signal.reason?.name === "TimeoutError";
      return {
        success: false,
        error: {
          code: timedOut ? "REQUEST_TIMEOUT" : "REQUEST_CANCELLED",
          message: timedOut
            ? method === "GET"
              ? "Server terlalu lama merespons. Silakan coba lagi."
              : "Waktu tunggu habis. Hasil permintaan belum diketahui. Periksa data sebelum mencoba lagi."
            : "Permintaan dibatalkan.",
          statusCode: 0,
        },
      };
    }
    return {
      success: false,
      error: {
        message: "Tidak dapat terhubung ke server. Periksa koneksi internet Anda.",
        statusCode: 0,
      },
    };
  } finally {
    request.dispose?.();
  }
}
