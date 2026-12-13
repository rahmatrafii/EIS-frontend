import {
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
} from "@/constants/media-upload";
import { API } from "@/constants/api-endpoints";
import { apiRequest } from "./api";

/**
 * Hasil validasi file sebelum upload.
 */
interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Callback untuk progress upload (0–100).
 */
type ProgressCallback = (percent: number) => void;

/**
 * Validasi file sebelum unggah ke Supabase Storage.
 * Mengecek MIME type dan ukuran file berdasarkan mediaType.
 *
 * @param file - File yang dipilih user dari input
 * @param mediaType - Tipe media: AUDIO | VIDEO | IMAGE_INFOGRAPHIC | INTERACTIVE_LAB
 * @returns Hasil validasi: { valid, error? }
 */
export function validateMediaFile(
  file: File,
  mediaType: string
): ValidationResult {
  // 1. Cek apakah mediaType dikenali
  const allowedMimes = ALLOWED_MIME_TYPES[mediaType];
  if (!allowedMimes) {
    return { valid: false, error: `Tipe media "${mediaType}" tidak dikenali.` };
  }

  // 2. Cek MIME type file
  const isValidType = allowedMimes.some((mime) => {
    if (mime.endsWith("/*")) {
      // Wildcard match, contoh: "audio/*"
      return file.type.startsWith(mime.replace("/*", "/"));
    }
    return file.type === mime;
  });

  if (!isValidType) {
    const friendlyTypes: Record<string, string> = {
      AUDIO: "audio (MP3, WAV, OGG)",
      VIDEO: "video (MP4, WebM)",
      IMAGE_INFOGRAPHIC: "gambar (JPG, PNG, WebP, GIF)",
      INTERACTIVE_LAB: "JSON",
    };
    return {
      valid: false,
      error: `File harus berupa ${friendlyTypes[mediaType] ?? mediaType}. Tipe file yang diterima: ${file.type || "tidak dikenali"}.`,
    };
  }

  // 3. Cek ukuran file
  if (file.size === 0) return { valid: false, error: "File kosong. Pilih file lain." };
  const maxSize = MAX_FILE_SIZE[mediaType] ?? 50 * 1024 * 1024;
  if (file.size > maxSize) {
    const maxMB = Math.round(maxSize / (1024 * 1024));
    const fileMB = (file.size / (1024 * 1024)).toFixed(1);
    return {
      valid: false,
      error: `Ukuran file (${fileMB} MB) melebihi batas maksimal ${maxMB} MB.`,
    };
  }

  return { valid: true };
}

/**
 * Upload file langsung ke Supabase Storage dengan otorisasi API admin.
 * Menggunakan XMLHttpRequest agar bisa menangkap progress upload.
 *
 * @param file - File yang akan diupload
 * @param mediaType - Tipe media
 * @param onProgress - Callback opsional untuk update progress (0–100)
 * @returns Promise<string> — URL publik file yang berhasil diunggah
 * @throws Error jika upload gagal
 */
export async function uploadMedia(
  file: File,
  mediaType: string,
  onProgress?: ProgressCallback
): Promise<string> {
  const validation = validateMediaFile(file, mediaType);
  if (!validation.valid) throw new Error(validation.error);

  const result = await apiRequest<{ uploadUrl: string; publicUrl: string }>(API.admin.uploadSignature, {
    method: "POST",
    body: { mediaType, mimeType: file.type, size: file.size },
    timeoutMs: 15_000,
  });
  if (!result.success) throw new Error(result.error.message);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", result.data.uploadUrl);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.timeout = 180_000;

    // Progress handler
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    });

    // Success handler
    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(result.data.publicUrl);
        return;
      }
      let errorMessage = `Unggahan gagal (HTTP ${xhr.status}).`;
      try {
        const errorResponse = JSON.parse(xhr.responseText);
        if (typeof errorResponse.message === "string") errorMessage = errorResponse.message;
      } catch {
        // Gunakan pesan HTTP jika Supabase tidak mengembalikan JSON.
      }
      reject(new Error(errorMessage));
    });

    // Network error handler
    xhr.addEventListener("error", () => {
      reject(new Error("Gagal terhubung ke Supabase Storage. Periksa koneksi internet Anda."));
    });

    // Abort handler
    xhr.addEventListener("abort", () => {
      reject(new Error("Upload dibatalkan."));
    });
    xhr.addEventListener("timeout", () => {
      reject(new Error("Waktu unggah habis. Periksa koneksi dan coba lagi."));
    });

    xhr.send(file);
  });
}

/**
 * Format ukuran file ke string yang mudah dibaca.
 * Contoh: 1536000 → "1.5 MB"
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const size = bytes / Math.pow(1024, i);
  return `${size.toFixed(i > 0 ? 1 : 0)} ${units[i]}`;
}
