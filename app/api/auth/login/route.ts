import type { NextRequest } from "next/server";

import { authenticate } from "@/lib/server/authenticate";

// POST /api/auth/login -> backend POST /auth/login
export function POST(request: NextRequest) {
  return authenticate(request, "/auth/login");
}
