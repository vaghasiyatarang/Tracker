import { backend } from "@/lib/api/client";
import type {
  AttendanceHistory,
  AttendanceQuery,
  ClockInResponse,
  ClockOutResponse,
} from "@/types/attendance";

// Employee only. The server decides the time; nothing is sent in the body.
export const attendanceService = {
  clockIn: () => backend<ClockInResponse>("/attendance/clock-in", { method: "POST" }),

  clockOut: () => backend<ClockOutResponse>("/attendance/clock-out", { method: "POST" }),

  getHistory: (query?: AttendanceQuery) =>
    backend<AttendanceHistory>("/attendance/history", { query }),
};
