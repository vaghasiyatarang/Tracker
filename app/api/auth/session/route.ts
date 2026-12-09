import { NextResponse } from "next/server";

import { clearAuthCookie, getAuthToken } from "@/lib/server/auth-cookie";
import { callBackend } from "@/lib/server/backend";
import type { Company, UserRole } from "@/types/auth";

interface ProfileResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  company: Company | null;
}

// GET /api/auth/session
// Returns { session: null } when nobody is logged in (this is not an error),
// otherwise the user and company, checked against the backend.
export async function GET() {
  const token = await getAuthToken();

  if (!token) {
    return NextResponse.json({ session: null });
  }

  const response = await callBackend("/users/profile", { token });

  // Token expired, or the account was deactivated
  if (response.status === 401) {
    await clearAuthCookie();

    return NextResponse.json({ session: null });
  }

  const data: ProfileResponse | null = await response.json().catch(() => null);

  if (!response.ok || !data?.company) {
    return NextResponse.json(
      {
        statusCode: response.ok ? 502 : response.status,
        message: "Could not load your account. Please try again.",
      },
      { status: response.ok ? 502 : response.status },
    );
  }

  return NextResponse.json({
    session: {
      user: {
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        companyId: data.company.id,
      },
      company: data.company,
    },
  });
}
