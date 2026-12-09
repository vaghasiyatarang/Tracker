
import type { ReactNode } from "react";

export interface EmployeeRecord {
  id: string;
  name: string | null;
  email: string;
  status: string;
  createdAt: string;
}

export const cardClass =
  "rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900";

export const inputClass =
  "h-11 w-full rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100";

export const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-teal-600 dark:hover:bg-teal-500";

export const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800";

export function unwrapResponse<T>(response: unknown): T {
  if (
    response &&
    typeof response === "object" &&
    "data" in response
  ) {
    return response.data as T;
  }

  return response as T;
}

export function getInitials(value: string): string {
  return (
    value
      .trim()
      .split(/[\s@._-]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase() || "U"
  );
}

export function formatDate(
  value?: string | null,
  timezone = "UTC"
): string {
  if (!value) return "—";

  try {
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: dateOnly ? "UTC" : timezone,
    }).format(
      new Date(dateOnly ? `${value}T00:00:00Z` : value)
    );
  } catch {
    return "—";
  }
}

export function formatTime(
  value?: string | null,
  timezone = "UTC"
): string {
  if (!value) return "—";

  try {
    return new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      timeZone: timezone,
    }).format(new Date(value));
  } catch {
    return "—";
  }
}

export function formatDuration(seconds: number): string {
  const total = Math.max(
    0,
    Math.floor(Number.isFinite(seconds) ? seconds : 0)
  );

  return [
    Math.floor(total / 3600),
    Math.floor((total % 3600) / 60),
    total % 60,
  ]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export function Avatar({
  name,
  large = false,
}: {
  name: string;
  large?: boolean;
}) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center bg-teal-100 font-bold text-teal-800 dark:bg-teal-500/15 dark:text-teal-300 ${
        large
          ? "h-20 w-20 rounded-2xl text-3xl"
          : "h-12 w-12 rounded-xl text-lg"
      }`}
    >
      {getInitials(name)}
    </div>
  );
}

export function StatusBadge({
  status,
}: {
  status: string;
}) {
  const colors: Record<string, string> = {
    active:
      "bg-green-50 text-green-700 dark:bg-green-500/10 dark:text-green-400",
    working:
      "bg-teal-50 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400",
    pending:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
    inactive:
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    revoked:
      "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400",
    completed:
      "bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400",
    not_started:
      "bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${
        colors[status] ||
        "bg-stone-100 text-stone-600 dark:bg-neutral-800 dark:text-neutral-400"
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />

      {status.replace(/_/g, " ")}
    </span>
  );
}

export function StatCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string | number;
  description?: string;
  icon?: IconName;
}) {
  return (
    <div className={`${cardClass} p-5`}>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-stone-500 dark:text-neutral-400">
          {title}
        </p>

        {icon && (
          <div className="rounded-xl bg-teal-50 p-2.5 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400">
            <Icon name={icon} className="h-5 w-5" />
          </div>
        )}
      </div>

      <p className="mt-3 text-3xl font-bold tracking-tight text-stone-950 dark:text-neutral-50">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-stone-500 dark:text-neutral-400">
          {description}
        </p>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="px-6 py-12 text-center">
      <Icon
        name="users"
        className="mx-auto h-9 w-9 text-stone-400"
      />

      <h3 className="mt-4 font-semibold text-stone-800 dark:text-neutral-100">
        {title}
      </h3>

      <p className="mt-2 text-sm text-stone-500 dark:text-neutral-400">
        {description}
      </p>
    </div>
  );
}

export function LoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee information"
      className="animate-pulse space-y-5"
    >
      <div className="h-8 w-48 rounded-lg bg-stone-200 dark:bg-neutral-800" />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div
            key={index}
            className="h-40 rounded-2xl bg-stone-200 dark:bg-neutral-800"
          />
        ))}
      </div>
    </div>
  );
}

export type IconName =
  | "users"
  | "user"
  | "mail"
  | "check"
  | "clock"
  | "calendar"
  | "plus"
  | "search"
  | "arrowRight"
  | "arrowLeft"
  | "edit"
  | "refresh"
  | "close"
  | "shield"
  | "chart";

export function Icon({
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
        <path d="M2 21v-2a7 7 0 0 1 14 0v2M16 3a4 4 0 0 1 0 8M22 21v-2a7 7 0 0 0-4-6" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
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
        <path d="M8 3v4M16 3v4M3 10h18" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    arrowRight: <path d="M4 12h16m-7-7 7 7-7 7" />,
    arrowLeft: <path d="M20 12H4m7-7-7 7 7 7" />,
    edit: (
      <>
        <path d="m15 5 4 4M4 20l4-1 12-12-4-4L4 15z" />
      </>
    ),
    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2 6" />
        <path d="M20 4v7h-7" />
      </>
    ),
    close: <path d="m6 6 12 12M18 6 6 18" />,
    shield: (
      <>
        <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18M8 16v-5M13 16V7M18 16V4" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}
