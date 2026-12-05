import Link from 'next/link';
import type { ReactNode } from 'react';

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold text-amber-400">
            Cinema
          </Link>
          <div className="flex items-center gap-5 text-sm text-slate-300">
            <Link href="/showtimes/demo" className="hover:text-white">
              Live Seat Demo
            </Link>
            <Link href="/tickets" className="hover:text-white">
              My Tickets
            </Link>
            <Link href="/staff/check-in" className="hover:text-white">
              Staff
            </Link>
            <Link href="/admin" className="hover:text-white">
              Admin
            </Link>
            <Link href="/login" className="rounded-md bg-amber-500 px-3 py-1.5 font-semibold text-slate-950">
              Sign In
            </Link>
          </div>
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-8">{children}</main>
    </div>
  );
}
