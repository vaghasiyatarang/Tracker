import { redirect } from "next/navigation";

import { ROUTES } from "@/lib/routes";

// Logged-in users never see this: proxy.ts sends them to their dashboard.
export default function Home() {
  redirect(ROUTES.login);
}
