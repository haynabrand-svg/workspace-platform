import { cookies } from "next/headers";

const API_BASE_URL = process.env.API_BASE_URL ?? "http://127.0.0.1:8000";
export const ACCESS_COOKIE = "workspace_access";
export const REFRESH_COOKIE = "workspace_refresh";

type TokenPair = { access: string; refresh: string };
type RefreshResult =
  | { status: "refreshed"; tokens: TokenPair }
  | { status: "invalid" }
  | { status: "unavailable" };

type RefreshRequestEntry = { promise: Promise<RefreshResult>; expiresAt: number };
const refreshRequests = new Map<string, RefreshRequestEntry>();

async function requestRefreshTokens(refreshToken: string): Promise<RefreshResult> {
  const now = Date.now();
  for (const [token, entry] of refreshRequests) {
    if (entry.expiresAt > 0 && entry.expiresAt <= now) refreshRequests.delete(token);
  }
  const pending = refreshRequests.get(refreshToken);
  if (pending && (pending.expiresAt === 0 || pending.expiresAt > now)) return pending.promise;
  if (pending) refreshRequests.delete(refreshToken);

  const request = (async (): Promise<RefreshResult> => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/token/refresh/`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ refresh: refreshToken }),
        cache: "no-store",
      });

      if (response.status === 400 || response.status === 401) {
        return { status: "invalid" };
      }
      if (!response.ok) return { status: "unavailable" };

      const payload = (await response.json()) as Partial<TokenPair>;
      if (typeof payload.access !== "string" || typeof payload.refresh !== "string") {
        return { status: "unavailable" };
      }
      return { status: "refreshed", tokens: { access: payload.access, refresh: payload.refresh } };
    } catch {
      return { status: "unavailable" };
    }
  })();

  const entry: RefreshRequestEntry = { promise: request, expiresAt: 0 };
  refreshRequests.set(refreshToken, entry);
  void request.then((result) => {
    if (refreshRequests.get(refreshToken) === entry) {
      // Reuse a successful rotation briefly so slightly staggered requests
      // carrying the previous cookie receive the same replacement token.
      entry.expiresAt = Date.now() + (result.status === "refreshed" ? 30_000 : 1_000);
    }
  });
  return request;
}

export async function refreshAuthSession(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
): Promise<"refreshed" | "invalid" | "unavailable" | "missing"> {
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    cookieStore.delete(ACCESS_COOKIE);
    cookieStore.delete(REFRESH_COOKIE);
    return "missing";
  }

  const result = await requestRefreshTokens(refreshToken);
  if (result.status === "invalid") {
    cookieStore.delete(ACCESS_COOKIE);
    cookieStore.delete(REFRESH_COOKIE);
    return "invalid";
  }
  if (result.status === "unavailable") return "unavailable";

  setAuthCookies(cookieStore, result.tokens);
  return "refreshed";
}

export async function backendFetch(
  path: string,
  init: RequestInit = {},
  options: { refreshOnUnauthorized?: boolean } = {},
) {
  const cookieStore = await cookies();
  const headers = new Headers(init.headers);
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (accessToken) headers.set("authorization", `Bearer ${accessToken}`);

  const request = () =>
    fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });

  const response = await request();
  if (response.status !== 401 || options.refreshOnUnauthorized === false) return response;

  const refreshStatus = await refreshAuthSession(cookieStore);
  if (refreshStatus !== "refreshed") return response;

  const renewedAccessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!renewedAccessToken) return response;
  headers.set("authorization", `Bearer ${renewedAccessToken}`);
  return request();
}

export function setAuthCookies(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  tokens: TokenPair,
) {
  const secure = process.env.NODE_ENV === "production";
  cookieStore.set(ACCESS_COOKIE, tokens.access, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 15 * 60,
  });
  cookieStore.set(REFRESH_COOKIE, tokens.refresh, {
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
}
