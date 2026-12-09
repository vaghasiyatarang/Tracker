"use client";

import { useState } from "react";

import { useAuth } from "@/context/AuthContext";
import { getErrorMessage } from "@/lib/api/errors";

// Shows who is logged in and a logout button
export function UserMenu() {
  const { user, company, logout } = useAuth();
  const [error, setError] = useState<string | null>(null);

  async function handleLogout() {
    try {
      await logout();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="max-lg:mt-auto max-lg:grid max-lg:gap-2 max-lg:border-t max-lg:border-stone-200 max-lg:p-4 lg:ml-auto lg:flex lg:items-center lg:gap-2 dark:max-lg:border-neutral-800">
        <span className="bg-stone-200 inline-flex items-center justify-center rounded-2xl text-sm font-medium whitespace-nowrap text-stone-950 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:h-10 max-lg:border max-lg:border-stone-200 max-lg:px-4 max-lg:shadow-xs  lg:h-9 lg:px-3.5  dark:text-neutral-50 dark:focus-visible:outline-teal-500 dark:max-lg:border-neutral-700 ">
          <b> {user?.name}  -  {company?.name}</b> <span className="font-normal text-xs"> &nbsp;({user?.role})</span>
        </span>
      </div>
      <button type="button" className="underline" onClick={handleLogout}>
        <span className="inline-flex h-9 items-center justify-center gap-2 rounded-xl bg-teal-700 px-3.5 text-sm font-medium whitespace-nowrap text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 active:translate-y-px max-lg:ml-auto dark:bg-teal-500 dark:text-white dark:hover:bg-teal-400 dark:focus-visible:outline-teal-500">Logout</span>      </button>
      {error && <span role="alert">{error}</span>}
    </div>
  );
}
