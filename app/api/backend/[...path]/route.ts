import { NextResponse, type NextRequest } from "next/server";

import { clearAuthCookie, getAuthToken } from "@/lib/server/auth-cookie";
import { callBackend, relayResponse } from "@/lib/server/backend";

// The browser calls /api/backend/<path>. This route adds the access token
// from the httpOnly cookie and forwards the request to the NestJS API.
// Only these backend areas can be reached (login/registration have their own routes).
const ALLOWED_AREAS = ["employees", "attendance", "dashboard", "users"];
const ALLOWED_PATHS = ["auth/signup"];

async function forward(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const backendPath = path.join("/");

  if (path.some((part) => part === "." || part === "..")) {
    return NextResponse.json(
      { statusCode: 400, message: "Invalid path" },
      { status: 400 },
    );
  }

  if (!ALLOWED_PATHS.includes(backendPath) && !ALLOWED_AREAS.includes(path[0])) {
    return NextResponse.json(
      { statusCode: 404, message: "Not found" },
      { status: 404 },
    );
  }

  const token = await getAuthToken();
  const text = request.method === "GET" ? "" : await request.text();

  const response = await callBackend(`/${backendPath}`, {
    method: request.method,
    body: text || undefined,
    token,
    search: request.nextUrl.search,
  });

  // The token is no longer valid: remove it so the user can log in again
  if (response.status === 401 && token) {
    await clearAuthCookie();
  }

  return relayResponse(response);
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
