import type { Pagination } from "./api";
import type {
  AttendanceHistory,
  MonthSummary,
  WeekSummary,
  WorkDay,
} from "./attendance";

// active / inactive = registered employees, pending / revoked = invitations
export type EmployeeStatus = "active" | "inactive" | "pending" | "revoked";

export interface EmployeeItem {
  id: string;
  name: string | null; // null for invitations
  email: string;
  status: EmployeeStatus;
  createdAt: string;
}

export interface ListEmployeesQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: EmployeeStatus;
  sortBy?: "name" | "email" | "createdAt";
  order?: "asc" | "desc";
}

export interface EmployeeList {
  items: EmployeeItem[];
  pagination: Pagination;
}

export type InviteResult = "invited" | "already_invited" | "already_registered";

export interface AddEmployeesBody {
  emails: string[];
}

export interface AddEmployeesResponse {
  message: string;
  results: { email: string; result: InviteResult }[];
}

export interface EmployeeDetails {
  employee: EmployeeItem;
  // null for a pending invitation
  summary: {
    timezone: string;
    today: WorkDay;
    week: WeekSummary;
    month: MonthSummary;
  } | null;
  attendance: AttendanceHistory | null;
}

export interface UpdateEmployeeBody {
  name?: string;
  status?: "active" | "inactive" | "revoked";
}

export interface UpdateEmployeeResponse {
  message: string;
  employee: Partial<EmployeeItem> & { id: string };
}

export interface Employee {
    id: string;
    name: string;
    email: string;
    status: "active" | "inactive" | "pending";
    createdAt: string;
}