import { BACKEND_PROXY_PATH } from "@/lib/constants";
import { ApiError, createApiError } from "./errors";

type QueryValue = string | number | undefined | null;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  query?: object;
  signal?: AbortSignal;
  // Login and signup return 401/403 for wrong input: don't treat that as "session expired"
  skipUnauthorizedHandler?: boolean;
}

// The AuthProvider registers this so a 401 anywhere logs the user out in one place
let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

function buildQuery(query?: object): string {
  if (!query) return "";

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(query as Record<string, QueryValue>)) {
    if (value !== undefined && value !== null && value !== "") {
      params.set(key, String(value));
    }
  }

  const text = params.toString();

  return text ? `?${text}` : "";
}

// Calls a Next.js route (/api/auth/... or /api/backend/...)
export async function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = "GET", body, query, signal, skipUnauthorizedHandler } = options;

  let response: Response;

  try {
    response = await fetch(`${path}${buildQuery(query)}`, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: "same-origin",
      signal,
    });
  } catch (error) {
    // A cancelled request is not an error to show
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new ApiError(
      0,
      "Cannot reach the server. Check your connection and try again.",
    );
  }

  const data: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !skipUnauthorizedHandler) {
      unauthorizedHandler?.();
    }

    throw createApiError(response.status, data);
  }

  return data as T;
}

// Calls the NestJS backend through our server (the token is added there).
// Example: backend("/employees") calls GET <BACKEND_API_URL>/employees
export function backend<T>(path: string, options?: RequestOptions): Promise<T> {
  return request<T>(`${BACKEND_PROXY_PATH}${path}`, options);
}
