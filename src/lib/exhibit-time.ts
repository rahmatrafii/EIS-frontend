export const CHECK_IN_TIME_KEY = "eis_current_checkin";

const jakartaClock = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatVisitTime(value: string | null | undefined) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isFinite(timestamp) ? `${jakartaClock.format(timestamp)} WIB` : null;
}

export function formatInteractionDuration(seconds: number | null) {
  if (seconds == null) return "Belum tercatat";
  if (seconds < 60) return `${seconds} detik`;
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return remaining ? `${minutes} menit ${remaining} detik` : `${minutes} menit`;
}

export function readCheckInStart(value: string | null, exhibitId: string, interactionId: number) {
  if (!value) return null;
  try {
    const saved = JSON.parse(value);
    if (String(saved?.exhibitId) === exhibitId && saved.interactionId === interactionId
      && typeof saved.startTime === "string" && Number.isFinite(Date.parse(saved.startTime))) {
      return saved.startTime as string;
    }
  } catch {
    return null;
  }
  return null;
}
