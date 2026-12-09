import type { NextRequest } from "next/server";

import { authenticate } from "@/lib/server/authenticate";

// POST /api/auth/register-company -> backend POST /auth/register-company
export function POST(request: NextRequest) {
  return authenticate(request, "/auth/register-company");
}
