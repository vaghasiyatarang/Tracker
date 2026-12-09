import type {
  AttendanceRecord,
  MonthSummary,
  TodayAttendance,
  WeekSummary,
} from "./attendance";
import type { Company, User } from "./auth";

export interface DashboardQuery {
  date?: string; // YYYY-MM-DD, defaults to today in the company timezone
}

export interface EmployeeDashboard {
  employee: Pick<User, "id" | "name" | "email" | "role">;
  company: Pick<Company, "id" | "name" | "timezone">;
  today: TodayAttendance;
  week: WeekSummary;
  month: MonthSummary;
  recentAttendance: AttendanceRecord[];
}

export interface AdminStatistics {
  totalEmployees: number;
  activeEmployees: number;
  pendingInvitations: number;
  currentlyWorking: number;
  completedWorkday: number;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

export interface DailyAttendanceRow {
  employee: { id: string; name: string; email: string };
  status: "working" | "completed" | "not_started";
  sessions: number;
  firstClockIn: string | null;
  lastClockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

// In the admin dashboard the employee is filled in (populated) with name and email
export type AdminRecentAttendance = Omit<AttendanceRecord, "employeeId"> & {
  employeeId: { _id: string; name: string; email: string } | null;
};

export interface AdminDashboard {
  date: string;
  timezone: string;
  statistics: AdminStatistics;
  week: WeekSummary;
  month: MonthSummary;
  dailyAttendance: DailyAttendanceRow[];
  recentAttendance: AdminRecentAttendance[];
}
