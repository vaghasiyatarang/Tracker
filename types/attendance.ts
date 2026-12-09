import type { Pagination } from "./api";

export type AttendanceStatus = "working" | "completed";

export interface AttendanceRecord {
  _id: string;
  companyId: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours?: string; // e.g. "7h 30m"
  status: AttendanceStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClockInResponse {
  message: string;
  attendance: AttendanceRecord;
}

export interface ClockOutResponse {
  message: string;
  attendance: AttendanceRecord;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

export interface AttendanceQuery {
  from?: string;
  to?: string; 
  page?: number;
  limit?: number;
}

export interface AttendanceHistory {
  records: AttendanceRecord[];
  pagination: Pagination;
}

export interface WorkDay {
  date: string;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

export interface WorkPeriod {
  from: string;
  to: string;
  totalWorkSeconds: number;
  totalWorkHours: string;
  workingDays: number;
}

export interface WeekSummary extends WorkPeriod {
  days: WorkDay[]; 
}

export type MonthSummary = WorkPeriod;

export type TodayStatus = "not_started" | "working" | "completed";

export interface TodayAttendance {
  date: string;
  status: TodayStatus;
  isClockedIn: boolean;
  clockIn: string | null;
  clockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours: string;
  sessions: AttendanceRecord[];
}
