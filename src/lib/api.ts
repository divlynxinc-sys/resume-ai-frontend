// Production always uses Vercel's same-origin proxy. This deliberately ignores
// a stale VITE_API_URL deployment variable, which previously sent browsers
// directly to an old Railway hostname and caused CORS/DNS "Failed to fetch"
// errors. Local development may still opt into a custom API URL.
export const BASE_URL = import.meta.env.DEV
  ? (import.meta.env.VITE_API_URL ?? "/api")
  : "/api";
const AUTH_REQUEST_TIMEOUT_MS = 45_000;

async function fetchApi(path: string, options: RequestInit): Promise<Response> {
  if (!path.startsWith("/auth/")) {
    return fetch(`${BASE_URL}${path}`, options);
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), AUTH_REQUEST_TIMEOUT_MS);
  const upstreamSignal = options.signal;
  const abortFromUpstream = () => controller.abort();
  upstreamSignal?.addEventListener("abort", abortFromUpstream, { once: true });

  try {
    return await fetch(`${BASE_URL}${path}`, { ...options, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !upstreamSignal?.aborted) {
      throw new Error("The sign-in service is taking too long to respond. Please try again.");
    }
    if (error instanceof TypeError) {
      throw new Error("Unable to reach the sign-in service. Please check your connection and try again.");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
    upstreamSignal?.removeEventListener("abort", abortFromUpstream);
  }
}

function getToken() {
  return localStorage.getItem("accessToken");
}

function getRefreshToken() {
  return localStorage.getItem("refreshToken");
}

const PUBLIC_ROUTES = new Set([
  "/",
  "/pricing",
  "/terms",
  "/privacy",
  "/cookie-policy",
  "/security",
  "/enterprise",
  "/faq",
  "/forgot-password",
  "/login",
  "/signup",
]);

function shouldRedirectToLogin() {
  if (typeof window === "undefined") return false;
  return !PUBLIC_ROUTES.has(window.location.pathname);
}

// A 401 from an endpoint that establishes or refreshes a session is an auth
// result (for example, bad credentials), not an expired-session signal. Trying
// to refresh here hides the backend's useful error and can make a fresh login
// fail because of an unrelated stale refresh token.
const SESSION_ENDPOINTS = new Set([
  "/auth/login",
  "/auth/signup",
  "/auth/google",
  "/auth/refresh",
]);

function shouldAttemptRefresh(path: string) {
  return !SESSION_ENDPOINTS.has(path);
}

/**
 * Turn a FastAPI error body into a readable message. `detail` is a plain
 * string for most errors, but a Pydantic validation failure (422) sends an
 * array of `{msg, loc, type}` objects instead -- callers that only checked
 * `typeof detail === "string"` fell through to a raw "Request failed (422)"
 * for every validation error. Exported so the streaming services (which use
 * raw fetch, not this file's request wrapper) can share the same parsing.
 */
export function parseErrorDetail(data: unknown, status: number): string {
  const fallback = `Request failed (${status})`;
  const detail = (data as { detail?: unknown } | null | undefined)?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const first = detail[0] as { msg?: unknown } | undefined;
    return typeof first?.msg === "string" ? first.msg : fallback;
  }
  const message = (detail as { message?: unknown } | null | undefined)?.message;
  return typeof message === "string" ? message : fallback;
}

async function attemptRefresh(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;
  try {
    const res = await fetchApi("/auth/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      return null;
    }
    const data = await res.json();
    localStorage.setItem("accessToken", data.access_token);
    localStorage.setItem("refreshToken", data.refresh_token);
    return data.access_token as string;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (!isFormData) headers["Content-Type"] = "application/json";

  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let res = await fetchApi(path, { ...options, headers });

  const contentType = res.headers.get("content-type") ?? "";
  if (path.startsWith("/auth/") && res.ok && contentType.includes("text/html")) {
    throw new Error("The sign-in service is unavailable because the API route is misconfigured.");
  }

  if (res.status === 401 && shouldAttemptRefresh(path)) {
    const newToken = await attemptRefresh();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetchApi(path, { ...options, headers });
    } else {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      if (shouldRedirectToLogin()) {
        window.location.href = "/login";
      }
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (res.status === 204) return undefined as T;

  let data: any;
  try {
    data = await res.json();
  } catch {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return undefined as T;
  }

  if (!res.ok) {
    // 429 with our structured usage_limit_reached detail → dispatch a global event
    // so the UsageLimitModal can surface a friendly "weekly limit" message. We
    // still throw so the caller can react.
    if (
      res.status === 429 &&
      data?.detail &&
      typeof data.detail === "object" &&
      data.detail.code === "usage_limit_reached"
    ) {
      window.dispatchEvent(
        new CustomEvent("usage-limit-reached", {
          detail: {
            path,
            message: data.detail.message,
            resetsAt: data.detail.resets_at,
            feature: data.detail.feature,
          },
        }),
      );
      throw new Error(data.detail.message || "Weekly limit reached");
    }

    // 402 with our structured requires_plan detail → dispatch a global event so
    // the UpgradeModal can intercept it. We still throw so the caller can react.
    if (
      res.status === 402 &&
      data?.detail &&
      typeof data.detail === "object" &&
      data.detail.code === "requires_plan"
    ) {
      window.dispatchEvent(
        new CustomEvent("upgrade-required", {
          detail: { path, message: data.detail.message },
        }),
      );
      const err = new Error(data.detail.message || "Subscription required") as Error & {
        requiresPlan?: boolean;
      };
      err.requiresPlan = true;
      throw err;
    }

    // 402 interview_credits_required → AI Interviews are prepaid per interview
    // (not a plan feature), so this opens the buy-credits modal, not UpgradeModal.
    if (
      res.status === 402 &&
      data?.detail &&
      typeof data.detail === "object" &&
      data.detail.code === "interview_credits_required"
    ) {
      window.dispatchEvent(
        new CustomEvent("interview-credits-required", {
          detail: { path, message: data.detail.message },
        }),
      );
      const err = new Error(data.detail.message || "Interview credits required") as Error & {
        code?: string;
      };
      err.code = "interview_credits_required";
      throw err;
    }

    const fallbackMessage =
      res.status === 404
        ? "API endpoint not found. Check the backend URL or deployment."
        : `Request failed (${res.status})`;
    const msg =
      typeof data?.detail === "string"
        ? data.detail
        : Array.isArray(data?.detail)
        ? data.detail[0]?.msg ?? fallbackMessage
        : typeof data?.detail?.message === "string"
        ? data.detail.message
        : fallbackMessage;
    const genericErr = new Error(msg) as Error & { status?: number };
    genericErr.status = res.status;
    throw genericErr;
  }

  return data as T;
}

/**
 * Like apiRequest, but for endpoints that return a binary file (PDF/DOCX).
 * Reuses the same auth + 401-refresh handling, but returns a Blob instead of
 * parsing JSON. On error it parses the JSON `detail` so the UI can show why.
 */
export async function apiRequestBlob(path: string, body: unknown, options: RequestInit = {}): Promise<Blob> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const init: RequestInit = { method: "POST", ...options, headers, body: JSON.stringify(body) };
  let res = await fetch(`${BASE_URL}${path}`, init);

  if (res.status === 401) {
    const newToken = await attemptRefresh();
    if (newToken) {
      headers["Authorization"] = `Bearer ${newToken}`;
      res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
    } else {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      if (shouldRedirectToLogin()) window.location.href = "/login";
      throw new Error("Session expired. Please log in again.");
    }
  }

  if (!res.ok) {
    let detail = `Export failed (${res.status})`;
    let bodyRetryAt = NaN;
    try {
      const data = await res.json();
      if (typeof data?.detail === "string") detail = data.detail;
      else if (data?.detail?.message) detail = data.detail.message;
      if (typeof data?.detail?.retry_at === "string") bodyRetryAt = Date.parse(data.detail.retry_at);
    } catch {
      /* non-JSON error body */
    }
    if (res.status === 429) {
      const now = Date.now();
      const header = res.headers.get("Retry-After") ?? "";
      const headerRetryAt = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header);
      const retryAt = [headerRetryAt, bodyRetryAt].find((value) => Number.isFinite(value) && value > now);
      throw new BlobRateLimitError(detail, retryAt ?? now + 5000);
    }
    throw new Error(detail);
  }

  return res.blob();
}

export class BlobRateLimitError extends Error {
  readonly retryAt: number;

  constructor(message: string, retryAt: number) {
    super(message);
    this.retryAt = retryAt;
  }
}

const api = {
  get: <T>(path: string) => apiRequest<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "POST",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  patch: <T>(path: string, body?: unknown) =>
    apiRequest<T>(path, {
      method: "PATCH",
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  delete: <T>(path: string) => apiRequest<T>(path, { method: "DELETE" }),
};

export default api;
