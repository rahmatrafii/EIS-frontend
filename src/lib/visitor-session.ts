import { ROUTES } from "@/constants/routes";
import { clearActiveSessionId, getToken, removeToken } from "@/lib/token";

const visitorPaths = new Set<string>([
  ROUTES.home,
  ROUTES.profile,
  `${ROUTES.profile}/retention-status`,
  ROUTES.scan,
  ROUTES.exhibit.catalog,
  ROUTES.score,
  ROUTES.visitResult,
  ROUTES.quiz.preZoo,
  ROUTES.quiz.postZoo,
]);

export function getVisitorReturnPath(value: string | null): string | null {
  if (!value) return null;

  const pathname = value.split(/[?#]/, 1)[0].replace(/\/$/, "");
  if (!visitorPaths.has(pathname) && !/^\/exhibit\/\d+(?:\/lab)?$/.test(pathname)) return null;

  return value;
}

export function clearVisitorSession() {
  document.cookie = "eis_auth=; path=/; max-age=0";
  document.cookie = "eis_role=; path=/; max-age=0";
  removeToken();
  clearActiveSessionId();
  sessionStorage.removeItem("email");
  for (const key of Object.keys(sessionStorage)) {
    if (key.startsWith("eis_current_")) sessionStorage.removeItem(key);
  }
}

export function recoverVisitorSession(rejectedToken: string | null) {
  if (typeof window === "undefined" || getToken() !== rejectedToken) return;

  const { pathname, search, hash } = window.location;
  const destination = getVisitorReturnPath(pathname + search + hash);
  if (!destination) return;

  clearVisitorSession();
  window.location.replace(`${ROUTES.login}?redirect=${encodeURIComponent(destination)}`);
}
