
"use client";

import { dashboardService } from "@/services/dashboard";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";


// ==========================================
// Types
// ==========================================

interface DashboardStatistics {
  totalEmployees: number;
  activeEmployees: number;
  pendingInvitations: number;
  currentlyWorking: number;
  completedWorkday: number;
  totalWorkSeconds: number;
  totalWorkHours: string;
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

interface Employee {
  id: string;
  name: string;
  email: string;
}

interface DailyAttendance {
  employee: Employee;
  status: string;
  sessions: number;
  firstClockIn: string | null;
  lastClockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours: string;
}

interface RecentAttendance {
  _id: string;
  companyId: string;
  employeeId: {
    _id: string;
    name: string;
    email: string;
  } | null;
  date: string;
  clockIn: string;
  clockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminDashboardData {
  date: string;
  timezone: string;
  statistics: DashboardStatistics;
  week: PeriodSummary & {
    days: DailyWorkingHours[];
  };
  month: PeriodSummary;
  dailyAttendance: DailyAttendance[];
  recentAttendance: RecentAttendance[];
}

type StatusFilter =
  | "all"
  | "working"
  | "completed"
  | "not_started";

type CardColor =
  | "indigo"
  | "green"
  | "orange"
  | "blue"
  | "slate"
  | "purple";

const AUTO_REFRESH_INTERVAL = 30000;
const PAGE_SIZE = 5;

// ==========================================
// Helper Functions
// ==========================================

const formatDuration = (seconds: number): string => {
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

const formatWorkingHours = (seconds: number): string => {
  const total = Math.max(0, Math.floor(seconds || 0));

  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);

  return `${hours}h ${minutes}m`;
};

const formatDate = (date: string): string => {
  if (!date) return "--";

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
};

const formatDay = (date: string): string => {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
};

const formatTime = (
  date: string | null,
  timezone: string
): string => {
  if (!date) return "--";

  try {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(date));
  } catch {
    return "--";
  }
};

const getInitials = (name: string): string => {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "U"
  );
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
    "Unable to load dashboard. Please try again."
  );
};

// ==========================================
// Main Admin Dashboard
// ==========================================

export default function AdminDashboardClient() {
  const [dashboard, setDashboard] =
    useState<AdminDashboardData | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [lastUpdated, setLastUpdated] =
    useState<number | null>(null);

  const [autoRefresh, setAutoRefresh] = useState(true);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [attendancePage, setAttendancePage] = useState(1);
  const [recentPage, setRecentPage] = useState(1);

  const requestInProgress = useRef(false);

  // ==========================================
  // Fetch Dashboard API
  // ==========================================

  const fetchDashboard = useCallback(async () => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setRefreshing(true);

    try {
      setError("");

      const response =
        await dashboardService.getAdminDashboard();

      const result = response as
        | AdminDashboardData
        | { data: AdminDashboardData };

      // Supports both direct data and Axios response.
      const data =
        "data" in result ? result.data : result;

      if (
        !data?.statistics ||
        !data?.week ||
        !data?.month ||
        !Array.isArray(data?.dailyAttendance) ||
        !Array.isArray(data?.recentAttendance)
      ) {
        throw new Error("Invalid dashboard response.");
      }

      setDashboard(data);
      setLastUpdated(Date.now());
    } catch (error) {
      console.error("Admin dashboard error:", error);
      setError(getErrorMessage(error));
    } finally {
      requestInProgress.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial API call
  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  // ==========================================
  // Automatic Refresh
  // ==========================================

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void fetchDashboard();
      }
    }, AUTO_REFRESH_INTERVAL);

    return () => window.clearInterval(interval);
  }, [autoRefresh, fetchDashboard]);

  // Refresh when returning to browser tab
  useEffect(() => {
    if (!autoRefresh) return;

    const handleVisibility = () => {
      if (!document.hidden) {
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
  }, [autoRefresh, fetchDashboard]);

  // ==========================================
  // Employee Search & Filter
  // ==========================================

  const filteredAttendance = useMemo(() => {
    const records = dashboard?.dailyAttendance ?? [];
    const query = search.trim().toLowerCase();

    return records.filter((record) => {
      const matchesSearch =
        record.employee.name.toLowerCase().includes(query) ||
        record.employee.email.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === "all" ||
        record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [dashboard, search, statusFilter]);

  // Reset pagination when filters change
  useEffect(() => {
    setAttendancePage(1);
  }, [search, statusFilter]);

  const attendanceTotalPages = Math.max(
    1,
    Math.ceil(filteredAttendance.length / PAGE_SIZE)
  );

  const recentTotalPages = Math.max(
    1,
    Math.ceil(
      (dashboard?.recentAttendance.length ?? 0) / PAGE_SIZE
    )
  );

  // Keep pages valid after refreshing data
  useEffect(() => {
    setAttendancePage((page) =>
      Math.min(page, attendanceTotalPages)
    );

    setRecentPage((page) =>
      Math.min(page, recentTotalPages)
    );
  }, [attendanceTotalPages, recentTotalPages]);

  const visibleAttendance = filteredAttendance.slice(
    (attendancePage - 1) * PAGE_SIZE,
    attendancePage * PAGE_SIZE
  );

  const visibleRecentAttendance = (
    dashboard?.recentAttendance ?? []
  ).slice(
    (recentPage - 1) * PAGE_SIZE,
    recentPage * PAGE_SIZE
  );

  // ==========================================
  // Loading State
  // ==========================================

  if (loading) {
    return <DashboardSkeleton />;
  }

  // ==========================================
  // Error State
  // ==========================================

  if (!dashboard) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <Icon name="alert" className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-semibold text-slate-900">
            Unable to load dashboard
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error || "Dashboard data is unavailable."}
          </p>

          <button
            type="button"
            onClick={fetchDashboard}
            disabled={refreshing}
            className="mt-6 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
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
    statistics,
    week,
    month,
    dailyAttendance,
    recentAttendance,
  } = dashboard;

  const timezone = dashboard.timezone || "UTC";

  const notStarted = dailyAttendance.filter(
    (record) => record.status === "not_started"
  ).length;

  const working = dailyAttendance.filter(
    (record) => record.status === "working"
  ).length;

  const completed = dailyAttendance.filter(
    (record) => record.status === "completed"
  ).length;

  const otherStatuses = dailyAttendance.length -
    working -
    completed -
    notStarted;

  const stats: StatCardProps[] = [
    {
      title: "Total Employees",
      value: statistics.totalEmployees,
      description: "Registered employees",
      icon: "users",
      color: "indigo",
    },
    {
      title: "Active Employees",
      value: statistics.activeEmployees,
      description: "Active employee accounts",
      icon: "userCheck",
      color: "green",
    },
    {
      title: "Pending Invitations",
      value: statistics.pendingInvitations,
      description: "Awaiting acceptance",
      icon: "mail",
      color: "orange",
    },
    {
      title: "Currently Working",
      value: statistics.currentlyWorking,
      description: "Employees clocked in",
      icon: "activity",
      color: "green",
    },
    {
      title: "Completed Workday",
      value: statistics.completedWorkday,
      description: "Completed today's work",
      icon: "check",
      color: "blue",
    },
    {
      title: "Not Started",
      value: notStarted,
      description: "Not clocked in today",
      icon: "clock",
      color: "slate",
    },
  ];

  // ==========================================
  // Dashboard UI
  // ==========================================

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Page Header */}

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Admin Dashboard
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Monitor your workforce, attendance and working hours.
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500">

            <span className="inline-flex items-center gap-1.5">
              <Icon name="calendar" className="h-4 w-4" />
              {formatDate(dashboard.date)}
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Icon name="globe" className="h-4 w-4" />
              {timezone}
            </span>

          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600">

            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(event) =>
                setAutoRefresh(event.target.checked)
              }
              className="h-4 w-4 accent-indigo-600"
            />

            Auto refresh
          </label>

          <button
            type="button"
            onClick={fetchDashboard}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >

            <Icon
              name="refresh"
              className={`h-4 w-4 ${
                refreshing ? "animate-spin" : ""
              }`}
            />

            {refreshing ? "Refreshing..." : "Refresh"}

          </button>

        </div>
      </div>

      {/* Refresh Status */}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">

        <div className="flex items-center gap-2">

          <span
            className={`h-2 w-2 rounded-full ${
              error
                ? "bg-red-500"
                : autoRefresh
                  ? "animate-pulse bg-green-500"
                  : "bg-slate-400"
            }`}
          />

          {error
            ? "Dashboard refresh failed"
            : autoRefresh
              ? "Auto refresh every 30 seconds"
              : "Auto refresh paused"}

        </div>

        {lastUpdated && (
          <span>
            Last updated:{" "}
            {formatTime(
              new Date(lastUpdated).toISOString(),
              timezone
            )}
          </span>
        )}

      </div>

      {/* Error Notification */}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >

          <div className="flex items-center gap-2">
            <Icon name="alert" className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>

          <button
            type="button"
            onClick={() => setError("")}
            className="font-medium"
          >
            Dismiss
          </button>

        </div>
      )}

      {/* Employee Statistics */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Workforce Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">

          {stats.map((stat) => (
            <StatCard key={stat.title} {...stat} />
          ))}

        </div>

      </section>

      {/* Working Hours Summary */}

      <section>

        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          Working Hours Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

          <WorkingHoursCard
            title="Today's Working Hours"
            seconds={statistics.totalWorkSeconds}
            description={formatDate(dashboard.date)}
            icon="clock"
            color="indigo"
          />

          <WorkingHoursCard
            title="Weekly Working Hours"
            seconds={week.totalWorkSeconds}
            description={`${week.workingDays} working days`}
            dateRange={`${formatDate(week.from)} - ${formatDate(week.to)}`}
            icon="calendar"
            color="blue"
          />

          <WorkingHoursCard
            title="Monthly Working Hours"
            seconds={month.totalWorkSeconds}
            description={`${month.workingDays} working days`}
            dateRange={`${formatDate(month.from)} - ${formatDate(month.to)}`}
            icon="chart"
            color="purple"
          />

        </div>

      </section>

      {/* Charts */}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="min-w-0 xl:col-span-2">

          <WeeklyChart
            days={week.days}
            from={week.from}
            to={week.to}
            today={dashboard.date}
            totalSeconds={week.totalWorkSeconds}
          />

        </div>

        <AttendanceOverview
          working={working}
          completed={completed}
          notStarted={notStarted}
          other={otherStatuses}
        />

      </div>

      {/* Daily Attendance Table */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        {/* Table Header */}

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">

          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Today's Employee Attendance
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Monitor daily attendance and employee working status.
            </p>
          </div>

          <span className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-600">
            {dailyAttendance.length} Employees
          </span>

        </div>

        {/* Search & Filters */}

        <div className="flex flex-col gap-3 border-t border-slate-100 p-5 sm:flex-row sm:p-6">

          <div className="relative flex-1">

            <Icon
              name="search"
              className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search by employee name or email..."
              aria-label="Search employees"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
            />

          </div>

          <select
            value={statusFilter}
            aria-label="Filter attendance status"
            onChange={(event) =>
              setStatusFilter(
                event.target.value as StatusFilter
              )
            }
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >

            <option value="all">All Statuses</option>
            <option value="working">Currently Working</option>
            <option value="completed">Completed</option>
            <option value="not_started">Not Started</option>

          </select>

          {(search || statusFilter !== "all") && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
              }}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          )}

        </div>

        {/* Attendance Table */}

        {visibleAttendance.length === 0 ? (
          <EmptyState
            icon="users"
            title="No employees found"
            description={
              search || statusFilter !== "all"
                ? "Try changing your search or attendance filters."
                : "Employee attendance records will appear here."
            }
          />
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="border-y border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">

                <tr>
                  <TableHeading>Employee</TableHeading>
                  <TableHeading>Status</TableHeading>
                  <TableHeading>First Clock In</TableHeading>
                  <TableHeading>Last Clock Out</TableHeading>
                  <TableHeading>Sessions</TableHeading>
                  <TableHeading>Working Hours</TableHeading>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {visibleAttendance.map((record) => (
                  <tr
                    key={record.employee.id}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="px-5 py-4">

                      <EmployeeCell
                        name={record.employee.name}
                        email={record.employee.email}
                      />

                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={record.status} />
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatTime(
                        record.firstClockIn,
                        timezone
                      )}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatTime(
                        record.lastClockOut,
                        timezone
                      )}
                    </td>

                    <td className="px-5 py-4">

                      <span className="inline-flex min-w-8 items-center justify-center rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-600">
                        {record.sessions}
                      </span>

                    </td>

                    <td className="px-5 py-4 font-mono font-semibold text-slate-800">
                      {formatDuration(record.totalWorkSeconds)}
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        {/* Attendance Pagination */}

        <Pagination
          page={attendancePage}
          totalItems={filteredAttendance.length}
          pageSize={PAGE_SIZE}
          onPageChange={setAttendancePage}
        />

      </section>

      {/* Recent Attendance */}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex flex-wrap items-center justify-between gap-3 p-5 sm:p-6">

          <div>

            <h2 className="text-lg font-semibold text-slate-900">
              Recent Attendance Activity
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Latest clock-in and clock-out sessions across your company.
            </p>

          </div>

          <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
            {recentAttendance.length} Records
          </span>

        </div>

        {visibleRecentAttendance.length === 0 ? (
          <EmptyState
            icon="clock"
            title="No recent attendance"
            description="Recent employee working sessions will appear here."
          />
        ) : (
          <div className="overflow-x-auto">

            <table className="w-full whitespace-nowrap text-left text-sm">

              <thead className="border-y border-slate-100 bg-slate-50 text-xs uppercase tracking-wider text-slate-500">

                <tr>
                  <TableHeading>Employee</TableHeading>
                  <TableHeading>Date</TableHeading>
                  <TableHeading>Clock In</TableHeading>
                  <TableHeading>Clock Out</TableHeading>
                  <TableHeading>Duration</TableHeading>
                  <TableHeading>Status</TableHeading>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100">

                {visibleRecentAttendance.map((record) => (
                  <tr
                    key={record._id}
                    className="transition hover:bg-slate-50"
                  >

                    <td className="px-5 py-4">

                      <EmployeeCell
                        name={
                          record.employeeId?.name ||
                          "Unknown Employee"
                        }
                        email={
                          record.employeeId?.email || "--"
                        }
                      />

                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatDate(record.date)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatTime(record.clockIn, timezone)}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {formatTime(record.clockOut, timezone)}
                    </td>

                    <td className="px-5 py-4 font-mono font-semibold text-slate-800">
                      {formatDuration(record.totalWorkSeconds)}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={record.status} />
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        <Pagination
          page={recentPage}
          totalItems={recentAttendance.length}
          pageSize={PAGE_SIZE}
          onPageChange={setRecentPage}
        />

      </section>

      {/* Dashboard Footer */}

      <div className="flex items-start gap-2 text-xs text-slate-400">

        <Icon name="info" className="h-4 w-4 shrink-0" />

        <p>
          All attendance times are displayed in the company
          timezone ({timezone}). Working hours and attendance
          statuses are based on the latest dashboard API response.
        </p>

      </div>

    </main>
  );
}

// ==========================================
// Statistics Card
// ==========================================

interface StatCardProps {
  title: string;
  value: string | number;
  description: string;
  icon: IconName;
  color: CardColor;
}

const cardColors: Record<CardColor, string> = {
  indigo: "bg-indigo-100 text-indigo-600",
  green: "bg-green-100 text-green-600",
  orange: "bg-orange-100 text-orange-600",
  blue: "bg-blue-100 text-blue-600",
  slate: "bg-slate-100 text-slate-600",
  purple: "bg-purple-100 text-purple-600",
};

function StatCard({
  title,
  value,
  description,
  icon,
  color,
}: StatCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">

      <div className="flex items-start justify-between gap-2">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${cardColors[color]}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </div>

      </div>

      <h3 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">
        {value}
      </h3>

      <p className="mt-2 text-xs text-slate-500">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// Working Hours Card
// ==========================================

interface WorkingHoursCardProps {
  title: string;
  seconds: number;
  description: string;
  dateRange?: string;
  icon: IconName;
  color: CardColor;
}

function WorkingHoursCard({
  title,
  seconds,
  description,
  dateRange,
  icon,
  color,
}: WorkingHoursCardProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="flex items-center justify-between gap-3">

        <p className="text-sm font-medium text-slate-500">
          {title}
        </p>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${cardColors[color]}`}
        >
          <Icon name={icon} className="h-6 w-6" />
        </div>

      </div>

      <h3 className="mt-4 text-3xl font-bold text-slate-900">
        {formatWorkingHours(seconds)}
      </h3>

      <p className="mt-2 font-mono text-xs text-slate-400">
        {formatDuration(seconds)}
      </p>

      <div className="mt-4 border-t border-slate-100 pt-4">

        <p className="text-sm font-medium text-slate-600">
          {description}
        </p>

        {dateRange && (
          <p className="mt-1 text-xs text-slate-400">
            {dateRange}
          </p>
        )}

      </div>

    </div>
  );
}

// ==========================================
// Weekly Working Hours Chart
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
    0,
    ...days.map((day) => day.totalWorkSeconds)
  );

  // Round the chart scale to a readable value.
  const step =
    maxSeconds <= 3600
      ? 600
      : maxSeconds <= 28800
        ? 3600
        : 14400;

  const chartMax = Math.max(
    step * 4,
    Math.ceil(maxSeconds / (step * 4)) * step * 4
  );

  const axisLabels = Array.from(
    { length: 5 },
    (_, index) => chartMax - (chartMax / 4) * index
  );

  return (
    <section className="h-full rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">

      <div className="flex flex-wrap items-start justify-between gap-3">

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
            Weekly Total
          </p>

          <p className="mt-1 text-lg font-bold text-indigo-700">
            {formatWorkingHours(totalSeconds)}
          </p>

        </div>

      </div>

      {days.length === 0 ? (
        <EmptyState
          icon="chart"
          title="No weekly data"
          description="Weekly working hours will appear here."
        />
      ) : (
        <div className="mt-8 overflow-x-auto">

          <div className="min-w-[340px]">

            <div className="flex gap-3">

              {/* Y Axis */}

              <div className="flex h-56 w-16 shrink-0 flex-col justify-between text-right text-[10px] text-slate-400 sm:text-xs">

                {axisLabels.map((seconds, index) => (
                  <span key={index}>
                    {seconds === 0
                      ? "0"
                      : formatWorkingHours(seconds)}
                  </span>
                ))}

              </div>

              {/* Chart Area */}

              <div className="relative flex-1">

                {/* Grid Lines */}

                <div className="pointer-events-none absolute inset-0 flex h-56 flex-col justify-between">

                  {axisLabels.map((_, index) => (
                    <div
                      key={index}
                      className="w-full border-t border-dashed border-slate-200"
                    />
                  ))}

                </div>

                {/* Bars */}

                <div
                  className="relative grid gap-2 sm:gap-4"
                  style={{
                    gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
                  }}
                >

                  {days.map((day) => {
                    const height =
                      (day.totalWorkSeconds / chartMax) * 100;

                    const isToday = day.date === today;

                    return (
                      <div
                        key={day.date}
                        className="group flex min-w-0 flex-col items-center"
                      >

                        <div className="flex h-56 w-full items-end justify-center">

                          <div
                            title={`${formatDate(day.date)}: ${formatDuration(day.totalWorkSeconds)}`}
                            className={`relative w-full max-w-[48px] rounded-t-lg transition-all duration-500 ${
                              isToday
                                ? "bg-indigo-600"
                                : "bg-indigo-300"
                            }`}
                            style={{
                              height: `${height}%`,
                              minHeight:
                                day.totalWorkSeconds > 0
                                  ? "3px"
                                  : "0px",
                            }}
                          >

                            {day.totalWorkSeconds > 0 && (
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-slate-600">
                                {formatWorkingHours(
                                  day.totalWorkSeconds
                                )}
                              </span>
                            )}

                          </div>

                        </div>

                        <p
                          className={`mt-3 text-xs font-semibold ${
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

              </div>

            </div>

          </div>

        </div>
      )}

      <div className="mt-6 flex flex-wrap justify-center gap-5 text-xs text-slate-500">

        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-indigo-600" />
          Today
        </span>

        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-indigo-300" />
          Other Days
        </span>

      </div>

    </section>
  );
}

// ==========================================
// Attendance Overview Donut Chart
// ==========================================

interface AttendanceOverviewProps {
  working: number;
  completed: number;
  notStarted: number;
  other: number;
}

function AttendanceOverview({
  working,
  completed,
  notStarted,
  other,
}: AttendanceOverviewProps) {
  const total =
    working + completed + notStarted + other;

  const workingPercentage =
    total > 0 ? (working / total) * 100 : 0;

  const completedPercentage =
    total > 0 ? (completed / total) * 100 : 0;

  const notStartedPercentage =
    total > 0 ? (notStarted / total) * 100 : 0;

  const completedEnd =
    workingPercentage + completedPercentage;

  const notStartedEnd =
    completedEnd + notStartedPercentage;

  const chartBackground =
    total > 0
      ? `conic-gradient(
          #22c55e 0% ${workingPercentage}%,
          #6366f1 ${workingPercentage}% ${completedEnd}%,
          #cbd5e1 ${completedEnd}% ${notStartedEnd}%,
          #f59e0b ${notStartedEnd}% 100%
        )`
      : "#e2e8f0";

  const records = [
    {
      label: "Currently Working",
      value: working,
      color: "bg-green-500",
    },
    {
      label: "Completed",
      value: completed,
      color: "bg-indigo-500",
    },
    {
      label: "Not Started",
      value: notStarted,
      color: "bg-slate-300",
    },
    ...(other > 0
      ? [
          {
            label: "Other",
            value: other,
            color: "bg-amber-500",
          },
        ]
      : []),
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">

      <h2 className="text-lg font-semibold text-slate-900">
        Attendance Overview
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        Today's employee distribution
      </p>

      {/* Donut Chart */}

      <div className="flex justify-center py-7">

        <div
          role="img"
          aria-label={`${working} working, ${completed} completed, ${notStarted} not started, ${other} other`}
          className="relative flex h-44 w-44 items-center justify-center rounded-full"
          style={{ background: chartBackground }}
        >

          <div className="flex h-32 w-32 flex-col items-center justify-center rounded-full bg-white">

            <span className="text-4xl font-bold text-slate-900">
              {total}
            </span>

            <span className="mt-1 text-xs text-slate-500">
              Employees
            </span>

          </div>

        </div>

      </div>

      {/* Chart Legend */}

      <div className="space-y-4">

        {records.map((record) => (
          <div
            key={record.label}
            className="flex items-center justify-between gap-3"
          >

            <div className="flex items-center gap-2">

              <span
                className={`h-3 w-3 shrink-0 rounded-full ${record.color}`}
              />

              <span className="text-sm text-slate-600">
                {record.label}
              </span>

            </div>

            <div className="flex items-center gap-3">

              <span className="font-semibold text-slate-900">
                {record.value}
              </span>

              <span className="w-10 text-right text-xs text-slate-400">
                {total > 0
                  ? Math.round((record.value / total) * 100)
                  : 0}
                %
              </span>

            </div>

          </div>
        ))}

      </div>

      {/* Working Percentage */}

      <div className="mt-6 border-t border-slate-100 pt-5">

        <div className="flex justify-between text-xs">

          <span className="text-slate-500">
            Currently working
          </span>

          <span className="font-semibold text-green-600">
            {Math.round(workingPercentage)}%
          </span>

        </div>

        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">

          <div
            className="h-full rounded-full bg-green-500 transition-all duration-500"
            style={{
              width: `${workingPercentage}%`,
            }}
          />

        </div>

      </div>

    </section>
  );
}

// ==========================================
// Employee Cell
// ==========================================

function EmployeeCell({
  name,
  email,
}: {
  name: string;
  email: string;
}) {
  const avatarColors = [
    "bg-indigo-100 text-indigo-600",
    "bg-blue-100 text-blue-600",
    "bg-purple-100 text-purple-600",
    "bg-emerald-100 text-emerald-600",
    "bg-orange-100 text-orange-600",
  ];

  const colorIndex =
    Array.from(name).reduce(
      (total, char) => total + char.charCodeAt(0),
      0
    ) % avatarColors.length;

  return (
    <div className="flex items-center gap-3">

      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${avatarColors[colorIndex]}`}
      >
        {getInitials(name)}
      </div>

      <div>

        <p className="font-semibold text-slate-800">
          {name}
        </p>

        <p className="mt-0.5 text-xs text-slate-500">
          {email}
        </p>

      </div>

    </div>
  );
}

// ==========================================
// Status Badge
// ==========================================

function StatusBadge({
  status,
}: {
  status: string;
}) {
  const config: Record<
    string,
    {
      label: string;
      color: string;
      dot: string;
    }
  > = {
    working: {
      label: "Working",
      color: "bg-green-100 text-green-700",
      dot: "animate-pulse bg-green-500",
    },
    completed: {
      label: "Completed",
      color: "bg-indigo-100 text-indigo-700",
      dot: "bg-indigo-500",
    },
    not_started: {
      label: "Not Started",
      color: "bg-slate-100 text-slate-600",
      dot: "bg-slate-400",
    },
  };

  const current = config[status] || {
    label: status.replace(/_/g, " "),
    color: "bg-amber-100 text-amber-700",
    dot: "bg-amber-500",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium capitalize ${current.color}`}
    >

      <span
        className={`h-1.5 w-1.5 rounded-full ${current.dot}`}
      />

      {current.label}

    </span>
  );
}

// ==========================================
// Table Heading
// ==========================================

function TableHeading({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <th
      scope="col"
      className="px-5 py-4 font-medium"
    >
      {children}
    </th>
  );
}

// ==========================================
// Pagination Component
// ==========================================

interface PaginationProps {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

function Pagination({
  page,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const totalPages = Math.max(
    1,
    Math.ceil(totalItems / pageSize)
  );

  const currentPage = Math.min(page, totalPages);

  const start = (currentPage - 1) * pageSize + 1;
  const end = Math.min(
    currentPage * pageSize,
    totalItems
  );

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-5 py-4">

      <p className="text-xs text-slate-500 sm:text-sm">
        Showing{" "}
        <span className="font-medium text-slate-700">
          {start}-{end}
        </span>{" "}
        of{" "}
        <span className="font-medium text-slate-700">
          {totalItems}
        </span>{" "}
        records
      </p>

      <div className="flex items-center gap-2">

        <button
          type="button"
          aria-label="Previous page"
          onClick={() =>
            onPageChange(currentPage - 1)
          }
          disabled={currentPage <= 1}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >

          <Icon name="chevronLeft" className="h-4 w-4" />

          Previous

        </button>

        <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
          {currentPage} / {totalPages}
        </span>

        <button
          type="button"
          aria-label="Next page"
          onClick={() =>
            onPageChange(currentPage + 1)
          }
          disabled={currentPage >= totalPages}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >

          Next

          <Icon name="chevronRight" className="h-4 w-4" />

        </button>

      </div>

    </div>
  );
}

// ==========================================
// Empty State
// ==========================================

function EmptyState({
  icon,
  title,
  description,
}: {
  icon: IconName;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center border-t border-slate-100 px-6 py-12 text-center">

      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Icon name={icon} className="h-7 w-7" />
      </div>

      <h3 className="mt-4 font-semibold text-slate-700">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-sm text-slate-500">
        {description}
      </p>

    </div>
  );
}

// ==========================================
// Loading Skeleton
// ==========================================

function DashboardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading admin dashboard"
      className="min-h-screen animate-pulse space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8"
    >

      <div className="space-y-3">
        <div className="h-8 w-56 rounded-lg bg-slate-200" />
        <div className="h-4 w-72 max-w-full rounded bg-slate-200" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">

        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-36 rounded-2xl bg-slate-200"
          />
        ))}

      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">

        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="h-44 rounded-2xl bg-slate-200"
          />
        ))}

      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">

        <div className="h-96 rounded-2xl bg-slate-200 xl:col-span-2" />

        <div className="h-96 rounded-2xl bg-slate-200" />

      </div>

      {[1, 2].map((item) => (
        <div
          key={item}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
        >

          <div className="h-6 w-56 max-w-full rounded bg-slate-200" />

          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-12 rounded-lg bg-slate-100"
            />
          ))}

        </div>
      ))}

    </div>
  );
}

// ==========================================
// Reusable SVG Icons
// No external library required
// ==========================================

type IconName =
  | "users"
  | "userCheck"
  | "mail"
  | "activity"
  | "check"
  | "clock"
  | "calendar"
  | "chart"
  | "refresh"
  | "search"
  | "globe"
  | "alert"
  | "info"
  | "chevronLeft"
  | "chevronRight";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const icons: Record<IconName, ReactNode> = {
    users: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
        <path d="M16 3a4 4 0 0 1 0 8" />
        <path d="M22 21v-2a7 7 0 0 0-4-6" />
      </>
    ),

    userCheck: (
      <>
        <circle cx="9" cy="7" r="4" />
        <path d="M2 21v-2a7 7 0 0 1 14 0v2" />
        <path d="m16 11 2 2 4-4" />
      </>
    ),

    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    activity: (
      <path d="M2 12h5l3-8 4 16 3-8h5" />
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),

    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="M8 16v-5M13 16V7M18 16V4" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2 6" />
        <path d="M20 4v7h-7" />
      </>
    ),

    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),

    alert: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),

    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v6M12 7h.01" />
      </>
    ),

    chevronLeft: (
      <path d="m15 18-6-6 6-6" />
    ),

    chevronRight: (
      <path d="m9 18 6-6-6-6" />
    ),
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}
