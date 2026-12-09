"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import { getHomePath, ROUTES } from "@/lib/routes";
import type { UserRole } from "@/types/auth";

// Wrap a part of the app that only one role may see.
// (proxy.ts already redirects before the page loads; this checks again with the
// backend, so a deactivated account or a changed role is caught too.)
export function RoleGuard({
  role,
  children,
}: {
  role: UserRole;
  children: ReactNode;
}) {
  const router = useRouter();
  const { user, status, errorMessage, refreshSession } = useAuth();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace(ROUTES.login);
    } else if (status === "authenticated" && user && user.role !== role) {
      router.replace(getHomePath(user.role));
    }
  }, [status, user, role, router]);

  if (status === "error") {
    return (
      <div className="p-6">
        <p>{errorMessage}</p>
        <button type="button" className="mt-2 underline" onClick={refreshSession}>
          Try again
        </button>
      </div>
    );
  }

  if (status !== "authenticated" || user?.role !== role) {
    return <p className="p-6">Loading...</p>;
  }

  return <>{children}</>;
}
