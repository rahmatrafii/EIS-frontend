const adminRoute = /^\/admin\/(?:dashboard|exhibits(?:\/(?:new|\d+))?|quizzes(?:\/(?:new|\d+))?|analytics\/(?:exhibits|visitors(?:\/\d+)?))\/?$/;

export function adminReturnPath(path: string | null) {
  if (!path?.startsWith("/admin/")) return null;
  const url = new URL(path, "https://admin.invalid");
  if (url.origin !== "https://admin.invalid" || !adminRoute.test(url.pathname)) return null;
  return url.pathname + url.search + url.hash;
}
