
"use client";

import Link from "next/link";
import {
  useCallback,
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
  unwrapResponse,
  type EmployeeRecord,
} from "./EmployeeUI";

const filters = [
  { value: "all", label: "All Members" },
  { value: "active", label: "Active" },
  //   { value: "pending", label: "Pending" },
  { value: "inactive", label: "Inactive" },
  //   { value: "revoked", label: "Revoked" },
] as const;

const toastOptions = {
  duration: 4000,
  progress: true,
  position: "top-center",
  transition: "fadeIn",
  icon: "",
  sound: true,
} as const;

export default function AdminEmployeesClient() {
  const [employeeList, setEmployeeList] = useState<EmployeeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const inviteDialog = useRef<HTMLDialogElement>(null);
  const submittingRef = useRef(false);
  const latestRequest = useRef(0);

  // ==========================================
  // Fetch employee list
  // ==========================================

  const getEmployees = useCallback(async () => {
    const requestId = ++latestRequest.current;

    setLoading(true);
    setLoadError("");

    try {
      const response = await employeesService.list();

      const data = unwrapResponse<{
        items: EmployeeRecord[];
      }>(response);

      if (!Array.isArray(data?.items)) {
        throw new Error("Invalid employee list response.");
      }

      if (requestId === latestRequest.current) {
        setEmployeeList(data.items);
      }
    } catch (error) {
      if (requestId === latestRequest.current) {
        setLoadError(getErrorMessage(error));
      }
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void getEmployees();

    return () => {
      latestRequest.current++;
    };
  }, [getEmployees]);

  // ==========================================
  // Add employee popup
  // ==========================================

  const openInviteDialog = () => {
    setEmail("");
    setEmailError("");
    inviteDialog.current?.showModal();
  };

  const closeInviteDialog = () => {
    if (submittingRef.current) return;

    inviteDialog.current?.close();
    setEmail("");
    setEmailError("");
  };

  // ==========================================
  // Invite employee
  // ==========================================

  const handleAddEmployee = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (submittingRef.current) return;

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setEmailError("Email is required.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setEmailError("Please enter a valid email address.");
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setEmailError("");

    try {
      const response = await employeesService.add({
        emails: [normalizedEmail],
      });

      const data = unwrapResponse<{
        message?: string;
        results?: unknown[];
      }>(response);

      showToast.success(
        data?.message || "Invitation request processed.",
        toastOptions
      );

      // Reset and close popup after successful request.
      setEmail("");
      inviteDialog.current?.close();

      // Automatically refresh the employee list.
      await getEmployees();

    } catch (error) {
      const message = getErrorMessage(error);

      setEmailError(message);

      showToast.error(message, toastOptions);

    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // ==========================================
  // Statistics and filtering
  // ==========================================

  const activeCount = employeeList.filter(
    (employee) => employee.status === "active"
  ).length;

  const inactiveCount = employeeList.filter(
    (employee) => employee.status === "inactive"
  ).length;

  const pendingCount = employeeList.filter(
    (employee) => employee.status === "pending"
  ).length;

  const filteredEmployees = employeeList.filter((employee) => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      `${employee.name ?? ""} ${employee.email}`
        .toLowerCase()
        .includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      employee.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-neutral-950">

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">

        {/* Page header */}

        <header className="flex flex-wrap items-center justify-between gap-4">

          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-950 dark:text-neutral-50 sm:text-3xl">
              My Employees
            </h1>

            <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
              Manage your workspace members and invitations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">

            <button
              type="button"
              onClick={getEmployees}
              disabled={loading}
              className={secondaryButton}
            >
              <Icon
                name="refresh"
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />

              Refresh
            </button>

            <button
              type="button"
              onClick={openInviteDialog}
              className={primaryButton}
            >
              <Icon name="plus" className="h-4 w-4" />

              Add Employee
            </button>

          </div>

        </header>

        {/* Error notification */}

        {loadError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-500/10 dark:text-red-400"
          >
            <span>{loadError}</span>

            <button
              type="button"
              onClick={getEmployees}
              disabled={loading}
              className="font-semibold underline disabled:opacity-50"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Statistics */}

        {(!loading || employeeList.length > 0) && (
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <StatCard
              title="Total Employees"
              value={activeCount + inactiveCount}
              description="Registered employee accounts"
              icon="users"
            />
            <StatCard
              title="Active Employees"
              value={activeCount}
              description="Active workspace members"
              icon="check"
            />
            <StatCard
              title="Pending Invitations"
              value={pendingCount}
              description="Awaiting employee acceptance"
              icon="mail"
            />
            <StatCard
              title="Inactive Employees"
              value={inactiveCount}
              description="Deactivated employee accounts"
              icon="shield"
            />
          </section>
        )}

        {/* Search and status filters */}
        <section className={`${cardClass} space-y-4 p-4 sm:p-5`}>
          <div className="relative">
            <Icon
              name="search"
              className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employees by name or email..."
              aria-label="Search employees"
              className={`${inputClass} pl-10`}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {filters.map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={statusFilter === filter.value}
                onClick={() => setStatusFilter(filter.value)}
                className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${statusFilter === filter.value
                    ? "border-teal-700 bg-teal-700 text-white dark:border-teal-600 dark:bg-teal-600"
                    : "border-stone-200 text-stone-600 hover:bg-stone-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
                  }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </section>

        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-stone-800 dark:text-neutral-100">
            Workspace Members
          </h2>

          <p className="text-sm text-stone-500 dark:text-neutral-400">
            {filteredEmployees.length} of {employeeList.length} members
          </p>
        </div>

        {loading && employeeList.length === 0 ? (
          <LoadingSkeleton />
        ) : loadError && employeeList.length === 0 ? (
          <div className={cardClass}>
            <EmptyState
              title="Unable to load employees"
              description="Please refresh the page or try again."
            />
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className={cardClass}>
            <EmptyState
              title="No employees found"
              description={
                search || statusFilter !== "all"
                  ? "Try changing your search or filters."
                  : "Invite an employee to get started."
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredEmployees.map((employee) => (
              <EmployeeCard
                key={employee.id}
                employee={employee}
              />
            ))}
          </div>
        )}
      </main>

      <dialog
        ref={inviteDialog}
        aria-labelledby="invite-employee-title"
        onCancel={(event) => {
          if (submittingRef.current) {
            event.preventDefault();
          }
        }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-stone-200 bg-white p-0 text-stone-950 shadow-2xl backdrop:bg-black/50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-50"
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200 p-5 dark:border-neutral-800">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-teal-50 p-3 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
              <Icon name="mail" />
            </div>

            <div>
              <h2
                id="invite-employee-title"
                className="text-lg font-semibold"
              >
                Invite Employee
              </h2>

              <p className="mt-1 text-sm text-stone-500 dark:text-neutral-400">
                Add a new member to your workspace.
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close invitation popup"
            disabled={submitting}
            onClick={closeInviteDialog}
            className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 dark:hover:bg-neutral-800"
          >
            <Icon name="close" />
          </button>
        </div>

        <form
          onSubmit={handleAddEmployee}
          noValidate
          className="space-y-5 p-5"
        >
          <div>
            <label
              htmlFor="employee-email"
              className="mb-2 block text-sm font-medium"
            >
              Work Email <span className="text-red-500">*</span>
            </label>

            <input
              id="employee-email"
              type="email"
              placeholder="employee@company.com"
              value={email}
              disabled={submitting}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError("");
              }}
              className={inputClass}
              aria-invalid={Boolean(emailError)}
              autoComplete="email"
            />

            {emailError && (
              <p role="alert" className="mt-2 text-xs text-red-600">
                {emailError}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-teal-50 p-4 text-xs leading-relaxed text-teal-800 dark:bg-teal-500/10 dark:text-teal-300">
            An invitation will be sent to the employee's
            work email. They can join your workspace
            after accepting the invitation.
          </div>

          <div className="flex justify-end gap-2 border-t border-stone-200 pt-4 dark:border-neutral-800">
            <button
              type="button"
              disabled={submitting}
              onClick={closeInviteDialog}
              className={secondaryButton}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={primaryButton}
            >
              {submitting ? "Sending..." : "Send Invitation"}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

function EmployeeCard({
  employee,
}: {
  employee: EmployeeRecord;
}) {
  const name =
    employee.name?.trim() ||
    (employee.status === "pending"
      ? "Invited Employee"
      : employee.email);

  return (
    <article
      className={`${cardClass} flex min-w-0 flex-col p-5 transition hover:border-teal-300 hover:shadow-md dark:hover:border-teal-800`}
    >
      <div className="flex items-start justify-between gap-3">
        <Avatar name={employee.name || employee.email} />
        <StatusBadge status={employee.status} />
      </div>

      <div className="mt-4">
        <h3 className="break-words text-lg font-semibold text-stone-950 dark:text-neutral-50">
          {name}
        </h3>

        <p className="mt-1 break-all text-sm text-stone-500 dark:text-neutral-400">
          {employee.email}
        </p>

      </div>

      <div className="mt-5 space-y-3 border-t border-stone-100 pt-4 dark:border-neutral-800">
        <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-neutral-400">
          <Icon name="user" className="h-4 w-4" />
          {employee.status === "pending"
            ? "Pending Invitation"
            : "Employee"}
        </div>

        <div className="flex items-center gap-2 text-sm text-stone-500 dark:text-neutral-400">
          <Icon name="calendar" className="h-4 w-4" />
          <span>
            {employee.status === "pending" ? "Invited" : "Created"}:{" "}
            {formatDate(employee.createdAt)}
          </span>
        </div>
      </div>

      <div className="mt-auto pt-5">
        <Link
          href={`/admin/employees/${encodeURIComponent(employee.id)}`}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-sm font-semibold text-teal-700 transition hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-500/10 dark:text-teal-400 dark:hover:bg-teal-500/20"
        >
          View Details
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
