import { NextResponse, type NextRequest } from "next/server";

import { AUTH_COOKIE_NAME } from "@/lib/constants";
import { getHomePath, ROUTES } from "@/lib/routes";
import { getTokenPayload, isTokenExpired } from "@/lib/token";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const payload = token ? getTokenPayload(token) : null;
  const role = payload && !isTokenExpired(payload) ? payload.role : null;

  const redirectTo = (path: string) => {
    const response = NextResponse.redirect(new URL(path, request.url));

    // A cookie we cannot use (broken or expired) is removed
    if (token && !role) {
      response.cookies.delete(AUTH_COOKIE_NAME);
    }

    return response;
  };

  const isAdminArea = pathname === "/admin" || pathname.startsWith("/admin/");
  const isEmployeeArea =
    pathname === "/employee" || pathname.startsWith("/employee/");

  if (isAdminArea || isEmployeeArea) {
    if (!role) return redirectTo(ROUTES.login);

    if (isAdminArea && role !== "admin") return redirectTo(getHomePath(role));
    if (isEmployeeArea && role !== "employee") return redirectTo(getHomePath(role));

    return NextResponse.next();
  }

  // Public pages (/, /login, /register, /signup): logged-in users go to their dashboard
  if (role) return redirectTo(getHomePath(role));

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/login", "/register", "/signup", "/admin/:path*", "/employee/:path*"],
};
