
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";

import { getErrorMessage } from "@/lib/api/errors";
import { employeesService } from "@/services/employees";
import { showToast } from "nextjs-toast-notify";

import {
  Avatar,
  EmptyState,
  Icon,
  LoadingSkeleton,
  StatCard,
  StatusBadge,
  cardClass,
  inputClass,
  primaryButton,
  secondaryButton,
  formatDate,
  formatTime,
  formatDuration,
  unwrapResponse,
  type EmployeeRecord,
} from "../EmployeeUI";

interface WorkDay {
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

interface AttendanceRecord {
  _id?: string;
  date: string;
  clockIn: string | null;
  clockOut: string | null;
  totalWorkSeconds: number;
  totalWorkHours: string;
  status: string;
}

interface AttendancePagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  hasNextPage?: boolean;
}

interface EmployeeDetails {
  employee: EmployeeRecord;

  summary: {
    timezone: string;
    today: WorkDay;
    week: PeriodSummary & {
      days: WorkDay[];
    };
    month: PeriodSummary;
  } | null;

  attendance: {
    records: AttendanceRecord[];
    pagination: AttendancePagination;
  } | null;
}

interface AttendanceQuery {
  from?: string;
  to?: string;
  page: number;
  limit: number;
}

interface EmployeeUpdate {
  name?: string;
  status?: "active" | "inactive" | "revoked";
}

const PAGE_SIZE = 10;

const toastOptions = {
  duration: 4000,
  progress: true,
  position: "top-center",
  transition: "fadeIn",
  icon: "",
  sound: true,
} as const;


export default function EmployeeDetailsClient() {
  const { id } = useParams<{ id: string }>();

  if (!id) {
    return (
      <div className="p-6">
        Invalid employee ID.
      </div>
    );
  }

  return <EmployeeDetailsView key={id} id={id} />;
}


function EmployeeDetailsView({
  id,
}: {
  id: string;
}) {
  const [details, setDetails] = useState<EmployeeDetails | null>(null);

  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");

  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [query, setQuery] = useState<AttendanceQuery>({
    page: 1,
    limit: PAGE_SIZE,
  });

  const [refreshKey, setRefreshKey] = useState(0);

  const [editingName, setEditingName] = useState(false);
  const [employeeName, setEmployeeName] = useState("");
  const [nameError, setNameError] = useState("");

  const updateLock = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const getEmployeeDetails = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await employeesService.get(
          id,
          query
        );

        const data =
          unwrapResponse<EmployeeDetails>(response);

        if (!data?.employee?.id) {
          throw new Error("Invalid employee details response.");
        }

        if (!cancelled) {
          setDetails(data);
        }

      } catch (error) {
        if (!cancelled) {
          setError(getErrorMessage(error));
        }

      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void getEmployeeDetails();

    return () => {
      cancelled = true;
    };
  }, [id, query, refreshKey]);

  const refreshDetails = () => {
    setRefreshKey((value) => value + 1);
  };


  const updateEmployee = async (
    payload: EmployeeUpdate
  ): Promise<boolean> => {
    if (updateLock.current || loading) return false;

    updateLock.current = true;
    setUpdating(true);
    setError("");

    try {
      const response = await employeesService.update(
        id,
        payload
      );

      const result = unwrapResponse<{
        message?: string;
        employee?: Partial<EmployeeRecord>;
      }>(response);

      showToast.success(
        result?.message || "Employee updated successfully.",
        toastOptions
      );

      if (result?.employee) {
        setDetails((previous) =>
          previous
            ? {
                ...previous,
                employee: {
                  ...previous.employee,
                  ...result.employee,
                },
              }
            : previous
        );
      }

      setLoading(true);
      refreshDetails();

      return true;

    } catch (error) {
      showToast.error(
        getErrorMessage(error),
        toastOptions
      );

      return false;

    } finally {
      updateLock.current = false;
      setUpdating(false);
    }
  };

  const openEditName = () => {
    if (!details) return;

    setEmployeeName(details.employee.name || "");
    setNameError("");
    setEditingName(true);
  };

  const handleUpdateName = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const name = employeeName.trim();

    if (!name) {
      setNameError("Employee name is required.");
      return;
    }

    if (name === details?.employee.name) {
      setEditingName(false);
      return;
    }

    const success = await updateEmployee({ name });

    if (success) {
      setEditingName(false);
      setNameError("");
    }
  };

  const handleStatusChange = async () => {
    if (!details || updating || loading) return;

    const employee = details.employee;

    let nextStatus: EmployeeUpdate["status"];
    let confirmationMessage: string;

    switch (employee.status) {
      case "active":
        nextStatus = "inactive";
        confirmationMessage =
          `Deactivate ${employee.name || employee.email}? ` +
          "This account will lose access immediately.";
        break;

      case "inactive":
        nextStatus = "active";
        confirmationMessage =
          `Activate ${employee.name || employee.email}?`;
        break;

      case "pending":
        nextStatus = "revoked";
        confirmationMessage =
          `Revoke the invitation for ${employee.email}?`;
        break;

      default:
        return;
    }

    if (!window.confirm(confirmationMessage)) {
      return;
    }

    await updateEmployee({
      status: nextStatus,
    });
  };

  const handleApplyFilters = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setFilterError("");

    if (fromDate && toDate && fromDate > toDate) {
      setFilterError(
        "From date cannot be after the to date."
      );
      return;
    }

    setQuery({
      from: fromDate || undefined,
      to: toDate || undefined,
      page: 1,
      limit: PAGE_SIZE,
    });
  };

  const handleResetFilters = () => {
    setFromDate("");
    setToDate("");
    setFilterError("");

    setQuery({
      page: 1,
      limit: PAGE_SIZE,
    });
  };

  const handlePageChange = (page: number) => {
    if (page < 1 || loading) return;

    setQuery((previous) => ({
      ...previous,
      page,
    }));
  };

  if (!details && loading) {
    return (
      <main className="min-h-dvh bg-slate-50 p-6 dark:bg-neutral-950">
        <LoadingSkeleton />
      </main>
    );
  }

  if (!details) {
    return (
      <main className="min-h-dvh space-y-5 bg-slate-50 p-6 dark:bg-neutral-950">

        <Link
          href="/admin/employees"
          className={secondaryButton}
        >
          <Icon name="arrowLeft" className="h-4 w-4" />

          Back to Employees
        </Link>

        <div className={`${cardClass} p-8 text-center`}>

          <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
            Unable to load employee
          </h2>

          <p role="alert" className="mt-3 text-sm text-red-600">
            {error || "Employee information is unavailable."}
          </p>

          <button
            type="button"
            onClick={refreshDetails}
            className={`${primaryButton} mt-5`}
          >
            Try Again
          </button>

        </div>

      </main>
    );
  }

  const { employee, summary, attendance } = details;

  const timezone = summary?.timezone || "UTC";

  const displayName =
    employee.name?.trim() ||
    (employee.status === "pending"
      ? "Pending Invitation"
      : employee.email);

  const isPending = employee.status === "pending";
  const isRevoked = employee.status === "revoked";

  const canEditName =
    employee.status === "active" ||
    employee.status === "inactive";

  const canChangeStatus =
    canEditName || isPending;

  const statusActionLabel =
    employee.status === "active"
      ? "Deactivate Employee"
      : employee.status === "inactive"
        ? "Activate Employee"
        : "Revoke Invitation";

  const isDangerAction =
    employee.status === "active" ||
    employee.status === "pending";

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-neutral-950">

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* Page header */}

        <div className="flex flex-wrap items-center justify-between gap-3">

          <Link
            href="/admin/employees"
            className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-teal-700 dark:text-neutral-400 dark:hover:text-teal-400"
          >
            <Icon name="arrowLeft" className="h-4 w-4" />

            Back to Employees
          </Link>

          <button
            type="button"
            onClick={refreshDetails}
            disabled={loading || updating}
            className={secondaryButton}
          >
            <Icon
              name="refresh"
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />

            {loading ? "Refreshing..." : "Refresh"}
          </button>

        </div>

        {/* API Error */}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-500/10 dark:text-red-400"
          >
            {error}

            <p className="mt-1 text-xs">
              Previously loaded information may be out of date.
            </p>
          </div>
        )}

        {/* Employee profile card */}

        <section className={`${cardClass} overflow-hidden`}>

          {/* Banner */}

          <div className="relative h-28 overflow-hidden bg-gradient-to-r from-teal-800 via-teal-700 to-teal-500 sm:h-36">

            <div className="absolute -right-10 -top-24 h-64 w-64 rounded-full bg-white/10" />

            <div className="absolute -bottom-32 right-36 h-64 w-64 rounded-full bg-white/10" />

          </div>

          <div className="relative p-5 sm:p-7">

            <div className="flex flex-wrap items-end justify-between gap-5">

              <div className="flex flex-wrap items-end gap-4">

                <div className="-mt-16 rounded-2xl border-4 border-white shadow-sm dark:border-neutral-900">
                  <Avatar name={displayName} large />
                </div>

                <div className="min-w-0">

                  <h1 className="break-words text-2xl font-bold text-stone-950 dark:text-neutral-50 sm:text-3xl">
                    {displayName}
                  </h1>

                  <p className="mt-1 break-all text-sm text-stone-500 dark:text-neutral-400">
                    {employee.email}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-2">

                    <StatusBadge status={employee.status} />

                    <span className="text-xs text-stone-500 dark:text-neutral-400">
                      {isPending || isRevoked
                        ? "Workspace Invitation"
                        : "Employee"}
                    </span>

                  </div>

                </div>

              </div>

              {/* Account Actions */}

              <div className="flex flex-wrap gap-2">

                {canEditName && (
                  <button
                    type="button"
                    onClick={openEditName}
                    disabled={updating || loading || Boolean(error)}
                    className={secondaryButton}
                  >
                    <Icon name="edit" className="h-4 w-4" />

                    Edit Name
                  </button>
                )}

                {canChangeStatus && (
                  <button
                    type="button"
                    onClick={handleStatusChange}
                    disabled={updating || loading || Boolean(error)}
                    className={
                      isDangerAction
                        ? "inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50 dark:border-red-900 dark:bg-red-500/10 dark:text-red-400"
                        : primaryButton
                    }
                  >
                    <Icon name="shield" className="h-4 w-4" />

                    {updating
                      ? "Updating..."
                      : statusActionLabel}
                  </button>
                )}

              </div>

            </div>

            {/* Employee metadata */}

            <div className="mt-6 grid grid-cols-1 gap-5 border-t border-stone-100 pt-5 sm:grid-cols-2 lg:grid-cols-4 dark:border-neutral-800">

              <InfoField
                label="Employee ID"
                value={employee.id}
              />

              <InfoField
                label={isPending ? "Invitation Date" : "Created Date"}
                value={formatDate(employee.createdAt, timezone)}
              />

              <InfoField
                label="Account Status"
                value={employee.status.replace(/_/g, " ")}
              />

              {summary && (
                <InfoField
                  label="Company Timezone"
                  value={timezone}
                />
              )}

            </div>

            {/* Edit name form */}

            {editingName && (
              <form
                onSubmit={handleUpdateName}
                className="mt-6 space-y-4 rounded-xl border border-teal-200 bg-teal-50/50 p-4 dark:border-teal-900 dark:bg-teal-500/5"
              >

                <h3 className="font-semibold text-stone-900 dark:text-neutral-100">
                  Update Employee Name
                </h3>

                <div>

                  <label
                    htmlFor="employee-name"
                    className="mb-2 block text-sm text-stone-600 dark:text-neutral-300"
                  >
                    Full Name
                  </label>

                  <input
                    id="employee-name"
                    type="text"
                    value={employeeName}
                    disabled={updating}
                    onChange={(event) => {
                      setEmployeeName(event.target.value);
                      setNameError("");
                    }}
                    className={inputClass}
                    placeholder="Enter employee name"
                  />

                  {nameError && (
                    <p role="alert" className="mt-2 text-xs text-red-600">
                      {nameError}
                    </p>
                  )}

                </div>

                <div className="flex flex-wrap justify-end gap-2">

                  <button
                    type="button"
                    onClick={() => setEditingName(false)}
                    disabled={updating}
                    className={secondaryButton}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={updating || loading}
                    className={primaryButton}
                  >
                    {updating ? "Saving..." : "Save Changes"}
                  </button>

                </div>

              </form>
            )}

          </div>

        </section>

        {/* Account status notice */}

        {isPending && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900 dark:bg-amber-500/10">

            <h3 className="font-semibold text-amber-800 dark:text-amber-300">
              Invitation Pending
            </h3>

            <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">
              This employee has not accepted the workspace
              invitation yet. Working hours and attendance
              will be available after they join.
            </p>

          </div>
        )}

        {isRevoked && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 dark:border-red-900 dark:bg-red-500/10">

            <h3 className="font-semibold text-red-700 dark:text-red-400">
              Invitation Revoked
            </h3>

            <p className="mt-2 text-sm text-red-600 dark:text-red-400">
              This invitation has been revoked.
            </p>

          </div>
        )}

        {employee.status === "inactive" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-700 dark:border-amber-900 dark:bg-amber-500/10 dark:text-amber-400">
            This employee's account is inactive.
            Activate their account to restore access.
          </div>
        )}

        {/* Working hours summary */}

        {summary && (
          <>

            <div>

              <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
                Working Hours Overview
              </h2>

              <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
                Employee attendance and recorded working hours.
              </p>

            </div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

              <StatCard
                title="Today's Working Hours"
                value={summary.today.totalWorkHours}
                description={formatDate(summary.today.date)}
                icon="clock"
              />

              <StatCard
                title="Weekly Working Hours"
                value={summary.week.totalWorkHours}
                description={`${summary.week.workingDays} working days`}
                icon="calendar"
              />

              <StatCard
                title="Monthly Working Hours"
                value={summary.month.totalWorkHours}
                description={`${summary.month.workingDays} working days`}
                icon="chart"
              />

              <StatCard
                title="Monthly Working Days"
                value={summary.month.workingDays}
                description={`${formatDate(summary.month.from)} – ${formatDate(summary.month.to)}`}
                icon="check"
              />

            </section>

            {/* Weekly working hours chart */}

            <WeeklyChart
              days={summary.week.days}
              from={summary.week.from}
              to={summary.week.to}
              totalWorkHours={summary.week.totalWorkHours}
              today={summary.today.date}
            />

          </>
        )}

        {/* Attendance history */}

        {attendance && (
          <section className={`${cardClass} overflow-hidden`}>

            <div className="p-5 sm:p-6">

              <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
                Attendance History
              </h2>

              <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
                View employee clock-in and clock-out records.
              </p>

            </div>

            {/* Date filters */}

            <form
              onSubmit={handleApplyFilters}
              className="space-y-3 border-y border-stone-100 bg-stone-50/50 p-5 dark:border-neutral-800 dark:bg-neutral-950/30"
            >

              <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_auto_auto]">

                <div>

                  <label
                    htmlFor="attendance-from"
                    className="mb-2 block text-xs font-medium text-stone-600 dark:text-neutral-400"
                  >
                    From Date
                  </label>

                  <input
                    id="attendance-from"
                    type="date"
                    value={fromDate}
                    max={toDate || undefined}
                    onChange={(event) => {
                      setFromDate(event.target.value);
                      setFilterError("");
                    }}
                    className={inputClass}
                  />

                </div>

                <div>

                  <label
                    htmlFor="attendance-to"
                    className="mb-2 block text-xs font-medium text-stone-600 dark:text-neutral-400"
                  >
                    To Date
                  </label>

                  <input
                    id="attendance-to"
                    type="date"
                    value={toDate}
                    min={fromDate || undefined}
                    onChange={(event) => {
                      setToDate(event.target.value);
                      setFilterError("");
                    }}
                    className={inputClass}
                  />

                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={primaryButton}
                >
                  <Icon name="search" className="h-4 w-4" />

                  Apply Filters
                </button>

                <button
                  type="button"
                  onClick={handleResetFilters}
                  disabled={loading}
                  className={secondaryButton}
                >
                  Reset
                </button>

              </div>

              {filterError && (
                <p role="alert" className="text-xs text-red-600">
                  {filterError}
                </p>
              )}

              {(query.from || query.to) && (
                <p className="text-xs text-teal-700 dark:text-teal-400">
                  Applied date range:{" "}
                  {query.from ? formatDate(query.from) : "Any date"}
                  {" – "}
                  {query.to ? formatDate(query.to) : "Any date"}
                </p>
              )}

            </form>

            {/* Attendance records */}

            {loading ? (
              <div
                role="status"
                className="p-8 text-center text-sm text-stone-500 dark:text-neutral-400"
              >
                Loading attendance records...
              </div>
            ) : (
              <AttendanceHistory
                attendance={attendance}
                timezone={timezone}
                requestedPage={query.page}
                limit={query.limit}
                onPageChange={handlePageChange}
                disabled={Boolean(error)}
              />
            )}

          </section>
        )}

        {/* No summary or attendance available */}

        {!summary && !attendance && !isPending && !isRevoked && (
          <div className={cardClass}>

            <EmptyState
              title="Attendance unavailable"
              description="No working hours or attendance information is currently available for this record."
            />

          </div>
        )}

      </main>

    </div>
  );
}


function InfoField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">

      <p className="text-xs text-stone-500 dark:text-neutral-400">
        {label}
      </p>

      <p className="mt-2 break-all text-sm font-semibold capitalize text-stone-800 dark:text-neutral-100">
        {value || "—"}
      </p>

    </div>
  );
}

function WeeklyChart({
  days,
  from,
  to,
  totalWorkHours,
  today,
}: {
  days: WorkDay[];
  from: string;
  to: string;
  totalWorkHours: string;
  today: string;
}) {
  const maxSeconds = Math.max(
    3600,
    ...days.map((day) => day.totalWorkSeconds)
  );

  return (
    <section className={`${cardClass} p-5 sm:p-6`}>

      <div className="flex flex-wrap items-start justify-between gap-4">

        <div>

          <h2 className="text-lg font-semibold text-stone-900 dark:text-neutral-50">
            Weekly Working Hours
          </h2>

          <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
            {formatDate(from)} – {formatDate(to)}
          </p>

        </div>

        <div className="rounded-xl bg-teal-50 px-4 py-3 dark:bg-teal-500/10">

          <p className="text-xs text-teal-600 dark:text-teal-400">
            Weekly Total
          </p>

          <p className="mt-1 text-xl font-bold text-teal-800 dark:text-teal-300">
            {totalWorkHours}
          </p>

        </div>

      </div>

      {days.length === 0 ? (
        <EmptyState
          title="No weekly data"
          description="Weekly working hours will appear here."
        />
      ) : (
        <div className="mt-7 space-y-5">

          {days.map((day) => {
            const percentage = Math.min(
              100,
              Math.max(
                0,
                (day.totalWorkSeconds / maxSeconds) * 100
              )
            );

            const isToday = day.date === today;

            const dayName = new Intl.DateTimeFormat(
              "en-IN",
              {
                weekday: "short",
                timeZone: "UTC",
              }
            ).format(new Date(`${day.date}T00:00:00Z`));

            return (
              <div
                key={day.date}
                className="grid grid-cols-[3rem_minmax(0,1fr)_4.5rem] items-center gap-3 sm:grid-cols-[5rem_minmax(0,1fr)_6rem]"
              >

                <div>

                  <p
                    className={`text-sm font-medium ${
                      isToday
                        ? "text-teal-700 dark:text-teal-400"
                        : "text-stone-600 dark:text-neutral-300"
                    }`}
                  >
                    {dayName}
                  </p>

                  <p className="mt-0.5 text-xs text-stone-400">
                    {day.date.slice(-2)}
                  </p>

                </div>

                <div className="h-7 overflow-hidden rounded-lg bg-stone-100 dark:bg-neutral-800">

                  <div
                    title={`${formatDate(day.date)}: ${formatDuration(day.totalWorkSeconds)}`}
                    className={`h-full rounded-lg transition-all duration-500 ${
                      isToday
                        ? "bg-teal-700 dark:bg-teal-500"
                        : "bg-teal-300 dark:bg-teal-800"
                    }`}
                    style={{
                      width: `${percentage}%`,
                    }}
                  />

                </div>

                <span className="text-right text-xs font-semibold text-stone-700 dark:text-neutral-200 sm:text-sm">
                  {day.totalWorkHours}
                </span>

              </div>
            );
          })}

        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-5 border-t border-stone-100 pt-4 text-xs text-stone-500 dark:border-neutral-800 dark:text-neutral-400">

        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-teal-700 dark:bg-teal-500" />

          Today
        </span>

        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-teal-300 dark:bg-teal-800" />

          Other Days
        </span>

      </div>

    </section>
  );
}

function AttendanceHistory({
  attendance,
  timezone,
  requestedPage,
  limit,
  onPageChange,
  disabled,
}: {
  attendance: NonNullable<EmployeeDetails["attendance"]>;
  timezone: string;
  requestedPage: number;
  limit: number;
  onPageChange: (page: number) => void;
  disabled: boolean;
}) {
  const records = attendance.records;
  const pagination = attendance.pagination || {};

  const totalPages =
    typeof pagination.totalPages === "number"
      ? Math.max(1, pagination.totalPages)
      : typeof pagination.total === "number"
        ? Math.max(
            1,
            Math.ceil(
              pagination.total / (pagination.limit || limit)
            )
          )
        : undefined;

  const canGoNext =
    typeof totalPages === "number"
      ? requestedPage < totalPages
      : typeof pagination.hasNextPage === "boolean"
        ? pagination.hasNextPage
        : records.length === limit;

  return (
    <>

      {/* Responsive attendance cards */}

      {records.length === 0 ? (
        <EmptyState
          title="No attendance records"
          description="No attendance sessions were found for this date range or page."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2 2xl:grid-cols-3">

          {records.map((record, index) => (
            <article
              key={
                record._id ||
                `${record.date}-${record.clockIn}-${index}`
              }
              className="rounded-xl border border-stone-200 p-4 dark:border-neutral-800"
            >

              <div className="flex flex-wrap items-center justify-between gap-2">

                <div className="flex items-center gap-2">

                  <Icon
                    name="calendar"
                    className="h-4 w-4 text-teal-600"
                  />

                  <p className="text-sm font-semibold text-stone-900 dark:text-neutral-100">
                    {formatDate(record.date)}
                  </p>

                </div>

                <StatusBadge status={record.status} />

              </div>

              {/* Duration */}

              <div className="mt-4 rounded-xl bg-stone-50 p-4 dark:bg-neutral-800/50">

                <p className="text-xs text-stone-500 dark:text-neutral-400">
                  Working Duration
                </p>

                <p className="mt-1 font-mono text-2xl font-bold text-teal-700 dark:text-teal-400">
                  {formatDuration(record.totalWorkSeconds)}
                </p>

              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">

                <div>

                  <p className="text-xs text-stone-500 dark:text-neutral-400">
                    Clock In
                  </p>

                  <p className="mt-1.5 text-sm font-semibold text-stone-800 dark:text-neutral-100">
                    {formatTime(record.clockIn, timezone)}
                  </p>

                </div>

                <div>

                  <p className="text-xs text-stone-500 dark:text-neutral-400">
                    Clock Out
                  </p>

                  <p className="mt-1.5 text-sm font-semibold text-stone-800 dark:text-neutral-100">
                    {record.clockOut
                      ? formatTime(record.clockOut, timezone)
                      : record.status === "working"
                        ? "In Progress"
                        : "—"}
                  </p>

                </div>

              </div>

            </article>
          ))}

        </div>
      )}

      {/* Server-side pagination */}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 p-4 dark:border-neutral-800">

        <p className="text-sm text-stone-500 dark:text-neutral-400">
          {records.length} records on this page

          {typeof pagination.total === "number" &&
            ` · ${pagination.total} total`}
        </p>

        <div className="flex flex-wrap items-center gap-2">

          <button
            type="button"
            disabled={requestedPage <= 1 || disabled}
            onClick={() => onPageChange(requestedPage - 1)}
            className={secondaryButton}
          >
            <Icon
              name="arrowLeft"
              className="h-4 w-4"
            />

            Previous
          </button>

          <span className="rounded-lg bg-teal-50 px-3 py-2 text-sm font-semibold text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
            {requestedPage}

            {totalPages !== undefined
              ? ` / ${totalPages}`
              : ""}
          </span>

          <button
            type="button"
            disabled={!canGoNext || disabled}
            onClick={() => onPageChange(requestedPage + 1)}
            className={secondaryButton}
          >
            Next

            <Icon
              name="arrowRight"
              className="h-4 w-4"
            />
          </button>

        </div>

      </div>

      <p className="px-5 pb-4 text-xs text-stone-400">
        All attendance times are displayed in the company
        timezone ({timezone}).
      </p>

    </>
  );
}
