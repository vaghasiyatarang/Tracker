import { NextResponse } from "next/server";

import { clearAuthCookie } from "@/lib/server/auth-cookie";

// POST /api/auth/logout: removes the cookie.
// (The backend uses stateless tokens, so there is nothing to call there.)
export async function POST() {
  await clearAuthCookie();

  return NextResponse.json({ message: "Logged out" });
}
