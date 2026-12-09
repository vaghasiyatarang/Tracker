import { cookies } from "next/headers";

import { AUTH_COOKIE_NAME, DEFAULT_COOKIE_MAX_AGE } from "@/lib/constants";
import { getTokenPayload } from "@/lib/token";

// The access token is stored in an httpOnly cookie:
// JavaScript in the browser can never read it (protects against XSS token theft).

export async function getAuthToken(): Promise<string | null> {
  const cookieStore = await cookies();

  return cookieStore.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export async function setAuthCookie(token: string) {
  const payload = getTokenPayload(token);

  // The cookie lives exactly as long as the token
  const maxAge = payload?.exp
    ? Math.max(1, payload.exp - Math.floor(Date.now() / 1000))
    : DEFAULT_COOKIE_MAX_AGE;

  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // also protects against cross-site (CSRF) requests
    path: "/",
    maxAge,
  });
}

export async function clearAuthCookie() {
  const cookieStore = await cookies();

  cookieStore.delete(AUTH_COOKIE_NAME);
}
