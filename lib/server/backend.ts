import { NextResponse } from "next/server";

// Base URL of the NestJS API, including the /api prefix. Server-side only.
const BACKEND_API_URL = (
  process.env.BACKEND_API_URL ?? "http://localhost:3000/api"
).replace(/\/$/, "");

interface BackendOptions {
  method?: string;
  body?: string;
  token?: string | null;
  search?: string; // query string, e.g. "?page=1"
}

// Calls the NestJS backend. Never throws: if the backend cannot be reached
// it returns a 502 response in the same error format as the backend.
export async function callBackend(
  path: string,
  options: BackendOptions = {},
): Promise<Response> {
  const headers: Record<string, string> = {};

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  try {
    return await fetch(`${BACKEND_API_URL}${path}${options.search ?? ""}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body,
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    return Response.json(
      {
        statusCode: 502,
        message: "Cannot reach the server. Please try again later.",
      },
      { status: 502 },
    );
  }
}

// Sends a backend response back to the browser unchanged (status + JSON body)
export async function relayResponse(response: Response) {
  const text = await response.text();

  return new NextResponse(text, {
    status: response.status,
    headers: { "Content-Type": "application/json" },
  });
}
