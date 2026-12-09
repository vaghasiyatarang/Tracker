import Link from "next/link";

import { ROUTES } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link href={ROUTES.login} className="mt-2 inline-block underline">
        Go to login
      </Link>
    </main>
  );
}
