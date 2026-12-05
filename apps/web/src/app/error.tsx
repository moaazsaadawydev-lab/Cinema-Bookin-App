'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center p-6 text-center">
      <h1 className="mb-2 text-2xl font-bold text-rose-400">Something went wrong</h1>
      <p className="mb-4 text-sm text-slate-300">{error.message}</p>
      <button
        onClick={() => reset()}
        className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950"
      >
        Try Again
      </button>
    </main>
  );
}
