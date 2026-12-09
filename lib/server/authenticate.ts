import { NextResponse, type NextRequest } from "next/server";

import { setAuthCookie } from "./auth-cookie";
import { callBackend } from "./backend";

interface AuthBackendResponse {
  accessToken?: string;
  user?: unknown;
  company?: unknown;
}

// Shared by login and company registration:
// forwards the form to the backend, stores the token in the cookie,
// and sends only { user, company } to the browser (never the token).
export async function authenticate(
  request: NextRequest,
  backendPath: "/auth/login" | "/auth/register-company",
) {
  const body = await request.text();

  const response = await callBackend(backendPath, { method: "POST", body });
  const data: AuthBackendResponse | null = await response
    .json()
    .catch(() => null);

  if (!response.ok) {
    return NextResponse.json(
      data ?? { statusCode: response.status, message: "Request failed" },
      { status: response.status },
    );
  }

  if (!data?.accessToken || !data.user || !data.company) {
    return NextResponse.json(
      { statusCode: 502, message: "Unexpected response from the server" },
      { status: 502 },
    );
  }

  await setAuthCookie(data.accessToken);

  return NextResponse.json({ user: data.user, company: data.company });
}
