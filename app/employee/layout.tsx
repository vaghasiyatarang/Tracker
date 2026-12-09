import Link from "next/link";
import type { ReactNode } from "react";

import { RoleGuard } from "@/components/RoleGuard";
import { UserMenu } from "@/components/UserMenu";
import { ROUTES } from "@/lib/routes";

export default function EmployeeLayout({ children }: { children: ReactNode }) {
  return (
    <RoleGuard role="employee">
      <header className="relative border-b border-stone-200 bg-stone-50 dark:border-neutral-800 dark:bg-neutral-950">
        <nav id="mm-cols" aria-label="Main">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 md:px-8">
            <a href="#" className="mr-4 flex shrink-0 items-center gap-2 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:focus-visible:outline-teal-500"><span className="flex size-7 items-center justify-center rounded-2xl bg-stone-950 text-white dark:bg-neutral-50 dark:text-neutral-950"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v8" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m8 6 4-4 4 4" /><path d="M16 18a4 4 0 0 0-8 0" /></svg></span><span className="text-[15px] font-semibold tracking-tight text-stone-950 dark:text-neutral-50">Tracker</span></a>
            <div id="mm-cols-menu" className="max-lg:fixed max-lg:inset-y-0 max-lg:right-0 max-lg:z-50 max-lg:hidden max-lg:w-full max-lg:max-w-sm max-lg:flex-col max-lg:bg-stone-50 max-lg:shadow-2xl max-lg:ring-1 max-lg:ring-stone-950/10 max-lg:transition-transform max-lg:duration-300 max-lg:ease-out max-lg:data-open:flex max-lg:motion-reduce:transition-none lg:flex lg:min-w-0 lg:flex-1 lg:items-center dark:max-lg:bg-neutral-900 dark:max-lg:ring-neutral-800 max-lg:starting:translate-x-full">
              <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-stone-200 px-4 lg:hidden dark:border-neutral-800">
                <span aria-hidden="true" className="flex items-center gap-2"><span className="flex size-7 items-center justify-center rounded-2xl bg-stone-950 text-white dark:bg-neutral-50 dark:text-neutral-950"><svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 2v8" /><path d="m4.93 10.93 1.41 1.41" /><path d="M2 18h2" /><path d="M20 18h2" /><path d="m19.07 10.93-1.41 1.41" /><path d="M22 22H2" /><path d="m8 6 4-4 4 4" /><path d="M16 18a4 4 0 0 0-8 0" /></svg></span><span className="text-[15px] font-semibold tracking-tight text-stone-950 dark:text-neutral-50">Halcyon</span></span>
                <button type="button" id="mm-cols-close" aria-label="Close menu" className="group -mr-2 inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-stone-950 transition-colors duration-150 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 dark:text-neutral-50 dark:hover:bg-neutral-800 dark:focus-visible:outline-teal-500"><svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg></button>
              </div>
              <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain p-4 lg:flex-row lg:items-center lg:overflow-visible lg:p-0">
                <li>
                  <span className="flex items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:rounded-2xl max-lg:px-3 max-lg:py-2.5 max-lg:text-base max-lg:text-stone-950 max-lg:hover:bg-stone-100 lg:h-9 lg:rounded-2xl lg:px-3 lg:text-sm lg:whitespace-nowrap lg:text-stone-600 lg:hover:text-stone-950 dark:focus-visible:outline-teal-500 dark:max-lg:text-neutral-50 dark:max-lg:hover:bg-neutral-800 dark:lg:text-neutral-400 dark:lg:hover:text-neutral-50">
                    <Link href={ROUTES.employeeDashboard}>Dashboard</Link>
                  </span>
                </li>
                <li>
                  <span className="flex items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:rounded-2xl max-lg:px-3 max-lg:py-2.5 max-lg:text-base max-lg:text-stone-950 max-lg:hover:bg-stone-100 lg:h-9 lg:rounded-2xl lg:px-3 lg:text-sm lg:whitespace-nowrap lg:text-stone-600 lg:hover:text-stone-950 dark:focus-visible:outline-teal-500 dark:max-lg:text-neutral-50 dark:max-lg:hover:bg-neutral-800 dark:lg:text-neutral-400 dark:lg:hover:text-neutral-50">
                    <Link href={ROUTES.employeeAttendance}>Attendance</Link>
                  </span>
                </li>
                <li>
                  <span className="flex items-center font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 max-lg:rounded-2xl max-lg:px-3 max-lg:py-2.5 max-lg:text-base max-lg:text-stone-950 max-lg:hover:bg-stone-100 lg:h-9 lg:rounded-2xl lg:px-3 lg:text-sm lg:whitespace-nowrap lg:text-stone-600 lg:hover:text-stone-950 dark:focus-visible:outline-teal-500 dark:max-lg:text-neutral-50 dark:max-lg:hover:bg-neutral-800 dark:lg:text-neutral-400 dark:lg:hover:text-neutral-50">
                    <Link href={ROUTES.employeeProfile}>Profile</Link>
                  </span>
                </li>
              </ul>

            </div>
            <UserMenu />
          </div>
        </nav>
      </header>



      {children}
    </RoleGuard>
  );
}
