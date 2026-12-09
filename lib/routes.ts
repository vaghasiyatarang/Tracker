import type { UserRole } from "@/types/auth";

export const ROUTES = {
  login: "/login",
  register: "/register",
  signup: "/signup",

  adminDashboard: "/admin/dashboard",
  adminEmployees: "/admin/employees",
  adminEmployee: (id: string) => `/admin/employees/${id}`,

  employeeDashboard: "/employee/dashboard",
  employeeAttendance: "/employee/attendance",
  employeeProfile: "/employee/profile",
} as const;

export function getHomePath(role: UserRole): string {
  return role === "admin" ? ROUTES.adminDashboard : ROUTES.employeeDashboard;
}
