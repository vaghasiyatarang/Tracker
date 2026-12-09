import type { ReactNode } from "react";

// Temporary content for pages that are not built yet
export function PlaceholderPage({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      {description && <p className="mt-2 text-sm opacity-70">{description}</p>}
      {children}
    </main>
  );
}
