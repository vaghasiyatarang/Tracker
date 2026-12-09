import type { UserRole } from "@/types/auth";

export interface TokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  companyId: string;
  exp?: number;
}

export function getTokenPayload(token: string): TokenPayload | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;

    const base64 = part
      .replace(/-/g, "+")
      .replace(/_/g, "/")
      .padEnd(Math.ceil(part.length / 4) * 4, "=");

    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const payload = JSON.parse(new TextDecoder().decode(bytes));

    if (payload?.role !== "admin" && payload?.role !== "employee") {
      return null;
    }

    return payload as TokenPayload;
  } catch {
    return null;
  }
}

export function isTokenExpired(payload: TokenPayload): boolean {
  return payload.exp !== undefined && payload.exp * 1000 <= Date.now();
}
