"use client";

import { usersService } from "@/services/users";
import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";

interface Company {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

interface EmployeeProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  company: Company | null;
}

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

const formatRole = (role: string): string => {
  return role
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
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

const formatCompanyTime = (
  timestamp: number,
  timezone: string
): string => {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(new Date(timestamp));
  } catch {
    return "Invalid timezone";
  }
};

export default function EmployeeProfileClient() {
  const [profile, setProfile] =
    useState<EmployeeProfile | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const [copiedField, setCopiedField] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  const fetchProfile = useCallback(async () => {
    try {
      setError("");

      const response = await usersService.getProfile();

      const result = response as
        | EmployeeProfile
        | { data: EmployeeProfile };

      // Supports direct response and Axios response.
      const data =
        "data" in result ? result.data : result;

      if (!data?.id) {
        throw new Error("Invalid profile response.");
      }

      setProfile(data);
    } catch (error) {
      console.error("Profile API error:", error);
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial API call
  useEffect(() => {
    void fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!copiedField) return;

    const timeout = window.setTimeout(() => {
      setCopiedField("");
    }, 2000);

    return () => window.clearTimeout(timeout);
  }, [copiedField]);

  const handleRefresh = async () => {
    if (refreshing) return;

    setRefreshing(true);
    await fetchProfile();
  };

  const handleCopy = async (
    value: string,
    field: string
  ) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
    } catch {
      setError("Unable to copy to clipboard.");
    }
  };

  if (loading) {
    return <ProfileSkeleton />;
  }

  if (!profile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-sm">

          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
            <Icon name="alert" className="h-7 w-7" />
          </div>

          <h2 className="mt-4 text-xl font-semibold text-slate-900">
            Unable to load profile
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error || "Profile information is unavailable."}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="mt-6 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {refreshing ? "Loading..." : "Try Again"}
          </button>

        </div>
      </div>
    );
  }

  const { company } = profile;

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* Page Header */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            My Profile
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            View your personal and company information.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon
            name="refresh"
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""
              }`}
          />

          {refreshing ? "Refreshing..." : "Refresh Profile"}
        </button>

      </div>

      {/* Error Notification */}

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            className="font-medium"
          >
            Dismiss
          </button>
        </div>
      )}
      
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-32 overflow-hidden bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 sm:h-44">
          <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-24 right-40 h-64 w-64 rounded-full bg-white/10" />
        </div>

        <div className="relative px-5 pb-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-indigo-100 text-3xl font-bold text-indigo-600 shadow-md sm:-mt-16 sm:h-32 sm:w-32 sm:text-4xl">
                {getInitials(profile.name)}
              </div>

              <div className="pb-1">
                <h2 className="break-words text-2xl font-bold text-slate-900">
                  {profile.name}
                </h2>

                <p className="mt-1 break-all text-sm text-slate-500">
                  {profile.email}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600">
                    {formatRole(profile.role)}
                  </span>
                  <AccountStatus isActive={profile.isActive} />
                </div>
              </div>
            </div>

            {company && (
              <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600">
                  <Icon name="building" className="h-5 w-5" />
                </div>

                <div>
                  <p className="text-xs text-slate-500">
                    Company
                  </p>

                  <p className="mt-0.5 font-semibold text-slate-800">
                    {company.name}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

          <SectionHeader
            icon="user"
            title="Personal Information"
            description="Your registered employee details."
          />

          <div className="space-y-6 p-6">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <InfoField
                icon="user"
                label="Full Name"
                value={profile.name}
              />

              <InfoField
                icon="mail"
                label="Email Address"
                value={profile.email}
              />

              <InfoField
                icon="shield"
                label="Employee Role"
                value={formatRole(profile.role)}
              />

              <InfoField
                icon="check"
                label="Account Status"
                value={
                  <AccountStatus
                    isActive={profile.isActive}
                  />
                }
              />

            </div>

            <div className="border-t border-slate-100 pt-5">

              <CopyField
                label="Employee ID"
                value={profile.id}
                copied={copiedField === "employeeId"}
                onCopy={() =>
                  handleCopy(profile.id, "employeeId")
                }
              />

            </div>

          </div>

        </section>

        {/* Company Information */}

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

          <SectionHeader
            icon="building"
            title="Company Information"
            description="Details about your organization."
          />

          {company ? (
            <div className="space-y-6 p-6">

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">

                <InfoField
                  icon="building"
                  label="Company Name"
                  value={company.name}
                />

                <InfoField
                  icon="mail"
                  label="Company Email"
                  value={company.email}
                />

                <InfoField
                  icon="globe"
                  label="Company Timezone"
                  value={company.timezone}
                />

                <InfoField
                  icon="clock"
                  label="Current Company Time"
                  value={
                    <span className="font-mono tabular-nums">
                      {formatCompanyTime(
                        currentTime,
                        company.timezone
                      )}
                    </span>
                  }
                />

              </div>

              <div className="border-t border-slate-100 pt-5">

                <CopyField
                  label="Company ID"
                  value={company.id}
                  copied={copiedField === "companyId"}
                  onCopy={() =>
                    handleCopy(company.id, "companyId")
                  }
                />

              </div>

            </div>
          ) : (
            <div className="p-10 text-center">

              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Icon
                  name="building"
                  className="h-7 w-7"
                />
              </div>

              <p className="mt-4 font-medium text-slate-700">
                No company assigned
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Your company information will appear here
                once a company is assigned to your account.
              </p>

            </div>
          )}

        </section>

      </div>

      {/* Account Overview */}

      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">

        <SectionHeader
          icon="shield"
          title="Account Overview"
          description="Your current account and organization status."
        />

        <div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-3">

          <OverviewCard
            icon="shield"
            label="Account Role"
            value={formatRole(profile.role)}
            color="indigo"
          />

          <OverviewCard
            icon="check"
            label="Account Status"
            value={profile.isActive ? "Active" : "Inactive"}
            color={profile.isActive ? "green" : "red"}
          />

          <OverviewCard
            icon="building"
            label="Organization"
            value={company?.name || "Not Assigned"}
            color="blue"
          />

        </div>

      </section>

    </main>
  );
}

function AccountStatus({
  isActive,
}: {
  isActive: boolean;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${isActive
          ? "bg-green-100 text-green-700"
          : "bg-red-100 text-red-700"
        }`}
    >
      <span
        className={`h-2 w-2 rounded-full ${isActive ? "bg-green-500" : "bg-red-500"
          }`}
      />

      {isActive ? "Active" : "Inactive"}
    </span>
  );
}

interface SectionHeaderProps {
  icon: IconName;
  title: string;
  description: string;
}

function SectionHeader({
  icon,
  title,
  description,
}: SectionHeaderProps) {
  return (
    <div className="flex items-center gap-3 border-b border-slate-100 p-6">

      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        <Icon name={icon} className="h-5 w-5" />
      </div>

      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          {title}
        </h2>

        <p className="mt-1 text-xs text-slate-500 sm:text-sm">
          {description}
        </p>
      </div>

    </div>
  );
}

interface InfoFieldProps {
  icon: IconName;
  label: string;
  value: ReactNode;
}

function InfoField({
  icon,
  label,
  value,
}: InfoFieldProps) {
  return (
    <div className="flex min-w-0 items-start gap-3">

      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
        <Icon name={icon} className="h-5 w-5" />
      </div>

      <div className="min-w-0">

        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <div className="mt-1.5 break-words text-sm font-semibold text-slate-800">
          {value || "--"}
        </div>

      </div>

    </div>
  );
}

interface CopyFieldProps {
  label: string;
  value: string;
  copied: boolean;
  onCopy: () => void;
}

function CopyField({
  label,
  value,
  copied,
  onCopy,
}: CopyFieldProps) {
  return (
    <div>

      <p className="mb-2 text-xs font-medium text-slate-500">
        {label}
      </p>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-3">

        <span className="min-w-0 break-all font-mono text-xs text-slate-700 sm:text-sm">
          {value}
        </span>

        <button
          type="button"
          onClick={onCopy}
          aria-label={`Copy ${label}`}
          title={`Copy ${label}`}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${copied
              ? "bg-green-100 text-green-700"
              : "bg-white text-slate-600 shadow-sm hover:bg-slate-200"
            }`}
        >
          <Icon
            name={copied ? "check" : "copy"}
            className="h-4 w-4"
          />

          {copied ? "Copied!" : "Copy"}
        </button>

      </div>

    </div>
  );
}

interface OverviewCardProps {
  icon: IconName;
  label: string;
  value: string;
  color: "indigo" | "green" | "red" | "blue";
}

function OverviewCard({
  icon,
  label,
  value,
  color,
}: OverviewCardProps) {
  const colors = {
    indigo: "bg-indigo-100 text-indigo-600",
    green: "bg-green-100 text-green-600",
    red: "bg-red-100 text-red-600",
    blue: "bg-blue-100 text-blue-600",
  };

  return (
    <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4">

      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${colors[color]}`}
      >
        <Icon name={icon} className="h-6 w-6" />
      </div>

      <div className="min-w-0">

        <p className="text-xs text-slate-500">
          {label}
        </p>

        <p className="mt-1 break-words text-lg font-semibold text-slate-900">
          {value}
        </p>

      </div>

    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading employee profile"
      className="min-h-screen animate-pulse space-y-6 bg-slate-50 p-4 sm:p-6 lg:p-8"
    >

      <div className="space-y-3">
        <div className="h-8 w-48 rounded-lg bg-slate-200" />
        <div className="h-4 w-64 rounded bg-slate-200" />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">

        <div className="h-40 bg-slate-200" />

        <div className="relative space-y-4 p-6">

          <div className="-mt-16 h-28 w-28 rounded-2xl border-4 border-white bg-slate-300" />

          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="h-4 w-56 rounded bg-slate-200" />

          <div className="flex gap-2">
            <div className="h-6 w-20 rounded-full bg-slate-200" />
            <div className="h-6 w-20 rounded-full bg-slate-200" />
          </div>

        </div>

      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">

        {[1, 2].map((item) => (
          <div
            key={item}
            className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6"
          >

            <div className="h-6 w-48 rounded bg-slate-200" />

            <div className="grid grid-cols-2 gap-6">

              {[1, 2, 3, 4].map((field) => (
                <div key={field} className="space-y-3">

                  <div className="h-4 w-20 rounded bg-slate-200" />
                  <div className="h-5 w-full rounded bg-slate-200" />

                </div>
              ))}

            </div>

            <div className="h-12 rounded-xl bg-slate-200" />

          </div>
        ))}

      </div>

      <div className="h-44 rounded-2xl bg-slate-200" />

    </div>
  );
}

type IconName =
  | "user"
  | "mail"
  | "building"
  | "globe"
  | "clock"
  | "shield"
  | "check"
  | "copy"
  | "refresh"
  | "alert"
  | "info";

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  const icons: Record<IconName, ReactNode> = {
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

    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M9 21v-4h6v4" />
        <path d="M9 7h.01M15 7h.01M9 12h.01M15 12h.01" />
      </>
    ),

    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    shield: (
      <>
        <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6l8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    copy: (
      <>
        <rect x="8" y="8" width="12" height="12" rx="2" />
        <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
      </>
    ),

    refresh: (
      <>
        <path d="M20 11a8 8 0 1 0-2 6" />
        <path d="M20 4v7h-7" />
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