"use client";

// Shown when something unexpected crashes while rendering a page
export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <button type="button" className="mt-2 underline" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
