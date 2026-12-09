import { backend } from "@/lib/api/client";
import type {
  AdminDashboard,
  DashboardQuery,
  EmployeeDashboard,
} from "@/types/dashboard";

export const dashboardService = {
  // Admin only
  getAdminDashboard: (query?: DashboardQuery) =>
    backend<AdminDashboard>("/dashboard/admin", { query }),

  // Employee only
  getEmployeeDashboard: (query?: DashboardQuery) =>
    backend<EmployeeDashboard>("/dashboard/me", { query }),
};
