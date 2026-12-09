"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { showToast } from "nextjs-toast-notify";
import { dashboardService } from "@/services/dashboard";
import { attendanceService } from "@/services/attendance";

// ==========================================
// Types
// ==========================================

interface AttendanceSession {
  _id: string;
  companyId: string;
  employeeId: string;
  date: string;
  clockIn: string;
  clockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface DailyWorkingHours {
  date: string;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

interface PeriodSummary {
  from: string;
  to: string;
  totalWorkSeconds: number;
  totalWorkHours: string;
  workingDays: number;
}

interface EmployeeDashboardData {
  employee: {
    id: string;
    name: string;
    email: string;
    role: string;
  };

  company: {
    id: string;
    name: string;
    timezone: string;
  };

  today: {
    date: string;
    status: string;
    isClockedIn: boolean;
    clockIn: string | null;
    clockOut: string | null;
    totalWorkSeconds: number;
    totalWorkHours: string;
    sessions: AttendanceSession[];
  };

  week: PeriodSummary & {
    days: DailyWorkingHours[];
  };

  month: PeriodSummary;

  recentAttendance: AttendanceSession[];
}

// ==========================================
// Helper Functions
// ==========================================

const formatDuration = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds || 0));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  return [
    String(hours).padStart(2, "0"),
    String(minutes).padStart(2, "0"),
    String(secs).padStart(2, "0"),
  ].join(":");
};

const formatWorkingHours = (seconds: number) => {
  const total = Math.max(0, Math.floor(seconds || 0));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  return `${hours}h ${minutes}m`;
};

const formatTime = (
  value: string | null,
  timezone: string
) => {
  if (!value) return "--";

  return new Intl.DateTimeFormat("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    timeZone: timezone,
  }).format(new Date(value));
};

const formatDate = (date: string) => {
  if (!date) return "--";

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
};

const formatDay = (date: string) => {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
};

const getErrorMessage = (error: unknown): string => {
  const err = error as {
    response?: {
      data?: {
        message?: string | string[];
      };
    };
    message?: string;
  };

  const message = err?.response?.data?.message;

  if (Array.isArray(message)) {
    return message.join(", ");
  }

  return (
    message ||
    err?.message ||
    "Something went wrong. Please try again."
  );
};

// ==========================================
// Main Component
// ==========================================

export default function EmployeeDashboardClient() {
  const [dashboard, setDashboard] =
    useState<EmployeeDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [liveSeconds, setLiveSeconds] = useState(0);
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [fetchedAt, setFetchedAt] = useState(Date.now());

  const actionLock = useRef(false);
  const requestId = useRef(0);

  // ==========================================
  // Fetch Employee Dashboard
  // ==========================================

  const fetchDashboard = useCallback(async () => {
    const id = ++requestId.current;

    try {
      setError("");

      const response: any =
        await dashboardService.getEmployeeDashboard();

      // Supports both direct data and Axios response.
      const data = (
        response?.data ?? response
      ) as EmployeeDashboardData;

      if (!data?.employee || !data?.today) {
        throw new Error("Invalid dashboard response.");
      }

      if (id !== requestId.current) return false;

      setDashboard(data);
      setFetchedAt(Date.now());
      setLiveSeconds(data.today.totalWorkSeconds || 0);

      return true;
    } catch (error) {
      if (id === requestId.current) {
        setError(getErrorMessage(error));
      }

      return false;
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  // Initial API call
  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  // ==========================================
  // Live Current Time
  // ==========================================

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  // ==========================================
  // Live Working Hours Timer
  // ==========================================

  useEffect(() => {
    if (!dashboard) return;

    const baseSeconds =
      dashboard.today.totalWorkSeconds || 0;

    if (!dashboard.today.isClockedIn) {
      setLiveSeconds(baseSeconds);
      return;
    }

    const updateTimer = () => {
      const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - fetchedAt) / 1000)
      );

      setLiveSeconds(baseSeconds + elapsedSeconds);
    };

    updateTimer();

    const interval = window.setInterval(updateTimer, 1000);

    return () => window.clearInterval(interval);
  }, [dashboard, fetchedAt]);

  // Refresh when returning to browser tab.
  useEffect(() => {
    const handleVisibility = () => {
      if (!document.hidden && !actionLock.current) {
        void fetchDashboard();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [fetchDashboard]);

  // ==========================================
  // Clock In / Clock Out
  // ==========================================

  const handleClockAction = async () => {
  if (!dashboard || actionLock.current) return;

  actionLock.current = true;
  setActionLoading(true);

  try {
    const isClockedIn = dashboard.today.isClockedIn;

    if (isClockedIn) {
      await attendanceService.clockOut();
    } else {
      await attendanceService.clockIn();
    }

    showToast.success(
      isClockedIn
        ? "Clocked out successfully!"
        : "Clocked in successfully!",
      {
        duration: 4000,
        progress: true,
        position: "top-center",
        transition: "fadeIn",
        icon: "",
        sound: true,
      }
    );

    await fetchDashboard();
  } catch (error) {
    showToast.error(getErrorMessage(error), {
      duration: 4000,
      progress: true,
      position: "top-center",
      transition: "fadeIn",
      icon: "",
      sound: true,
    });
  } finally {
    actionLock.current = false;
    setActionLoading(false);
  }
};

  // Manual refresh
  const handleRefresh = async () => {
    if (actionLock.current || refreshing) return;

    setRefreshing(true);
    await fetchDashboard();
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (!dashboard) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center">
          <h2 className="text-xl font-semibold text-gray-900">
            Unable to load dashboard
          </h2>

          <p className="mt-3 text-sm text-red-600">
            {error || "Dashboard data is unavailable."}
          </p>

          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="mt-6 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
          >
            {refreshing ? "Loading..." : "Try Again"}
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // Derived Dashboard Data
  // ==========================================

  const {
    employee,
    company,
    today,
    week,
    month,
    recentAttendance,
  } = dashboard;

  const timezone = company.timezone || "UTC";

  const extraSeconds = today.isClockedIn
    ? Math.max(0, liveSeconds - today.totalWorkSeconds)
    : 0;

  const weeklySeconds =
    week.totalWorkSeconds + extraSeconds;

  const monthlySeconds =
    month.totalWorkSeconds + extraSeconds;

  const weeklyDays = week.days.map((day) => ({
    ...day,
    totalWorkSeconds:
      day.totalWorkSeconds +
      (day.date === today.date ? extraSeconds : 0),
  }));

  const activeSession = today.sessions.find(
    (session) => !session.clockOut
  );

  // ==========================================
  // Dashboard UI
  // ==========================================

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Employee Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Welcome back, {employee.name}!
          </p>

          <p className="mt-1 text-sm text-slate-500">
            {formatDate(today.date)}
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={refreshing || actionLoading}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </div>

      {/* Notifications */}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>

          <button onClick={() => setError("")}>
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-center justify-between gap-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          <span>{success}</span>

          <button onClick={() => setSuccess("")}>
            Dismiss
          </button>
        </div>
      )}

      {/* Attendance & Profile */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        {/* Clock In / Clock Out Card */}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-2">

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Attendance
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Manage your daily working time
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                today.isClockedIn
                  ? "bg-green-100 text-green-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  today.isClockedIn
                    ? "animate-pulse bg-green-500"
                    : "bg-slate-400"
                }`}
              />

              {today.isClockedIn
                ? "Clocked In"
                : "Clocked Out"}
            </span>
          </div>

          {/* Timer */}

          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-500">
              Today's Working Time
            </p>

            <div className="mt-3 font-mono text-5xl font-bold tracking-tight text-slate-900 sm:text-6xl">
              {formatDuration(liveSeconds)}
            </div>

            <p className="mt-3 text-sm text-slate-400">
              Current time:{" "}
              {formatTime(
                new Date(currentTime).toISOString(),
                timezone
              )}{" "}
              ({timezone})
            </p>

            <button
              onClick={handleClockAction}
              disabled={actionLoading || refreshing}
              className={`mt-7 min-w-[200px] rounded-xl px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 ${
                today.isClockedIn
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {actionLoading
                ? "Please wait..."
                : today.isClockedIn
                  ? "Clock Out"
                  : "Clock In"}
            </button>

            {today.isClockedIn && activeSession && (
              <p className="mt-4 text-xs text-green-600">
                Current session started at{" "}
                {formatTime(activeSession.clockIn, timezone)}
              </p>
            )}
          </div>

          {/* Today's Summary */}

          <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">

            <div>
              <p className="text-xs text-slate-500">
                First Clock In
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {formatTime(today.clockIn, timezone)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Last Clock Out
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {formatTime(today.clockOut, timezone)}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Total Sessions
              </p>

              <p className="mt-2 text-sm font-semibold text-slate-800">
                {today.sessions.length}
              </p>
            </div>
          </div>
        </section>

        {/* Employee Profile */}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-semibold text-slate-900">
            Employee Profile
          </h2>

          <div className="flex flex-col items-center py-7">

            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-indigo-100 text-3xl font-bold uppercase text-indigo-600">
              {employee.name.charAt(0)}
            </div>

            <h3 className="mt-4 text-xl font-semibold text-slate-900">
              {employee.name}
            </h3>

            <p className="mt-1 break-all text-sm text-slate-500">
              {employee.email}
            </p>

            <span className="mt-3 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold capitalize text-indigo-600">
              {employee.role}
            </span>
          </div>

          <div className="space-y-4 border-t border-slate-100 pt-5">

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Company
              </span>

              <span className="font-medium text-slate-900">
                {company.name}
              </span>
            </div>

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Timezone
              </span>

              <span className="font-medium text-slate-900">
                {timezone}
              </span>
            </div>

            <div className="flex justify-between gap-3 text-sm">
              <span className="text-slate-500">
                Today's Status
              </span>

              <span className="font-medium capitalize text-slate-900">
                {today.status.replace(/_/g, " ")}
              </span>
            </div>

          </div>
        </section>
      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <StatCard
          title="Today's Working Hours"
          value={formatWorkingHours(liveSeconds)}
          description={`${today.sessions.length} attendance sessions`}
          color="indigo"
        />

        <StatCard
          title="Weekly Working Hours"
          value={formatWorkingHours(weeklySeconds)}
          description={`${week.workingDays} working days`}
          color="blue"
        />

        <StatCard
          title="Monthly Working Hours"
          value={formatWorkingHours(monthlySeconds)}
          description={`${month.workingDays} working days`}
          color="green"
        />

        <StatCard
          title="Monthly Working Days"
          value={String(month.workingDays)}
          description={`${formatDate(month.from)} - ${formatDate(month.to)}`}
          color="orange"
        />

      </div>

      {/* Weekly Chart */}

      <WeeklyChart
        days={weeklyDays}
        from={week.from}
        to={week.to}
        today={today.date}
        totalSeconds={weeklySeconds}
      />

      {/* Today's Attendance Sessions */}

      <AttendanceTable
        title="Today's Attendance Sessions"
        description={`All working sessions for ${formatDate(today.date)}`}
        sessions={today.sessions}
        timezone={timezone}
        currentTime={currentTime}
        showDate={false}
      />

      {/* Recent Attendance */}

      <AttendanceTable
        title="Recent Attendance"
        description="Your latest attendance records"
        sessions={recentAttendance}
        timezone={timezone}
        currentTime={currentTime}
        showDate={true}
      />

    </main>
  );
}

// ==========================================
// Statistics Card Component
// ==========================================

interface StatCardProps {
  title: string;
  value: string;
  description: string;
  color: "indigo" | "blue" | "green" | "orange";
}

function StatCard({
  title,
  value,
  description,
  color,
}: StatCardProps) {
  const colors = {
    indigo: "bg-indigo-100 text-indigo-600",
    blue: "bg-blue-100 text-blue-600",
    green: "bg-green-100 text-green-600",
    orange: "bg-orange-100 text-orange-600",
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">

      <div className="flex items-start justify-between gap-2">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
        >
          <svg
            width="21"
            height="21"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </div>

      </div>

      <h3 className="mt-4 text-3xl font-bold text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// Weekly Chart Component
// ==========================================

interface WeeklyChartProps {
  days: DailyWorkingHours[];
  from: string;
  to: string;
  today: string;
  totalSeconds: number;
}

function WeeklyChart({
  days,
  from,
  to,
  today,
  totalSeconds,
}: WeeklyChartProps) {
  const maxSeconds = Math.max(
    1,
    ...days.map((day) => day.totalWorkSeconds)
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Weekly Working Hours
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {formatDate(from)} - {formatDate(to)}
          </p>
        </div>

        <div className="rounded-xl bg-indigo-50 px-4 py-3">
          <p className="text-xs text-indigo-500">
            Total Working Hours
          </p>

          <p className="mt-1 text-lg font-bold text-indigo-700">
            {formatWorkingHours(totalSeconds)}
          </p>
        </div>

      </div>

      {days.length === 0 ? (
        <p className="py-16 text-center text-sm text-slate-500">
          No weekly attendance data available.
        </p>
      ) : (
        <div className="mt-8 grid grid-cols-7 gap-2 sm:gap-5">

          {days.map((day) => {
            const height =
              (day.totalWorkSeconds / maxSeconds) * 100;

            const isToday = day.date === today;

            return (
              <div
                key={day.date}
                className="flex min-w-0 flex-col items-center"
              >

                <div className="mb-3 whitespace-nowrap text-[10px] font-medium text-slate-600 sm:text-xs">
                  {formatWorkingHours(day.totalWorkSeconds)}
                </div>

                <div className="flex h-44 w-full max-w-[65px] items-end overflow-hidden rounded-lg bg-slate-100 sm:h-56">

                  <div
                    title={`${formatDate(day.date)}: ${formatDuration(day.totalWorkSeconds)}`}
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      isToday
                        ? "bg-indigo-600"
                        : "bg-indigo-300"
                    }`}
                    style={{
                      height: `${height}%`,
                      minHeight:
                        day.totalWorkSeconds > 0 ? "4px" : "0px",
                    }}
                  />

                </div>

                <p
                  className={`mt-3 text-xs font-semibold sm:text-sm ${
                    isToday
                      ? "text-indigo-600"
                      : "text-slate-600"
                  }`}
                >
                  {formatDay(day.date)}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  {Number(day.date.split("-")[2])}
                </p>

              </div>
            );
          })}

        </div>
      )}

    </section>
  );
}

// ==========================================
// Attendance Table Component
// ==========================================

interface AttendanceTableProps {
  title: string;
  description: string;
  sessions: AttendanceSession[];
  timezone: string;
  currentTime: number;
  showDate?: boolean;
}

function AttendanceTable({
  title,
  description,
  sessions,
  timezone,
  currentTime,
  showDate = true,
}: AttendanceTableProps) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

      {/* Table Header */}

      <div className="flex flex-wrap items-center justify-between gap-3 p-6">

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {title}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {description}
          </p>
        </div>

        <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600">
          {sessions.length} Records
        </span>

      </div>

      {/* Empty State */}

      {sessions.length === 0 ? (
        <div className="border-t border-slate-100 px-6 py-12 text-center">

          <p className="font-medium text-slate-700">
            No attendance records
          </p>

          <p className="mt-2 text-sm text-slate-400">
            Your attendance sessions will appear here.
          </p>

        </div>
      ) : (
        <div className="overflow-x-auto">

          <table className="w-full whitespace-nowrap text-left text-sm">

            <thead className="border-y border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">

              <tr>
                <th className="px-6 py-4 font-medium">
                  #
                </th>

                {showDate && (
                  <th className="px-6 py-4 font-medium">
                    Date
                  </th>
                )}

                <th className="px-6 py-4 font-medium">
                  Clock In
                </th>

                <th className="px-6 py-4 font-medium">
                  Clock Out
                </th>

                <th className="px-6 py-4 font-medium">
                  Working Time
                </th>

                <th className="px-6 py-4 font-medium">
                  Status
                </th>
              </tr>

            </thead>

            <tbody className="divide-y divide-slate-100">

              {sessions.map((session, index) => {
                const isActive = !session.clockOut;

                const duration = isActive
                  ? Math.max(
                      0,
                      Math.floor(
                        (currentTime -
                          new Date(session.clockIn).getTime()) /
                          1000
                      )
                    )
                  : session.totalWorkSeconds;

                return (
                  <tr
                    key={session._id}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="px-6 py-4 text-slate-500">
                      {index + 1}
                    </td>

                    {showDate && (
                      <td className="px-6 py-4 font-medium text-slate-700">
                        {formatDate(session.date)}
                      </td>
                    )}

                    <td className="px-6 py-4 text-slate-700">
                      {formatTime(session.clockIn, timezone)}
                    </td>

                    <td className="px-6 py-4 text-slate-700">
                      {formatTime(session.clockOut, timezone)}
                    </td>

                    <td className="px-6 py-4 font-mono font-medium text-slate-800">
                      {formatDuration(duration)}
                    </td>

                    <td className="px-6 py-4">

                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium capitalize ${
                          isActive
                            ? "bg-blue-100 text-blue-700"
                            : session.status === "completed"
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >

                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            isActive
                              ? "animate-pulse bg-blue-500"
                              : session.status === "completed"
                                ? "bg-green-500"
                                : "bg-slate-400"
                          }`}
                        />

                        {isActive
                          ? "In Progress"
                          : session.status.replace(/_/g, " ")}

                      </span>

                    </td>

                  </tr>
                );
              })}

            </tbody>
          </table>
        </div>
      )}

    </section>
  );
}

// ==========================================
// Loading Skeleton Component
// ==========================================

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="min-h-screen animate-pulse space-y-6 bg-slate-50 p-6"
    >

      <div className="h-8 w-64 rounded-lg bg-slate-200" />
      <div className="h-4 w-40 rounded bg-slate-200" />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="h-80 rounded-2xl bg-slate-200 xl:col-span-2" />

        <div className="h-80 rounded-2xl bg-slate-200" />

      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl bg-slate-200"
          />
        ))}

      </div>

      <div className="h-80 rounded-2xl bg-slate-200" />

      <div className="h-64 rounded-2xl bg-slate-200" />

    </div>
  );
}