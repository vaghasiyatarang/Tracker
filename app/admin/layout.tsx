import Link from "next/link";
import type { ReactNode } from "react";

import { RoleGuard } from "@/components/RoleGuard";
import { UserMenu } from "@/components/UserMenu";
import { ROUTES } from "@/lib/routes";
import Header from "@/components/Header";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="admin">
      {/* <header className="flex items-center justify-between gap-4 border-b p-4">
        <nav className="flex gap-4 text-sm">
          <Link href={ROUTES.adminDashboard}>Dashboard</Link>
          <Link href={ROUTES.adminEmployees}>Employees</Link>
        </nav>
        <UserMenu />
      </header> */}
      <Header />
      {children}
    </RoleGuard>
  );
}
