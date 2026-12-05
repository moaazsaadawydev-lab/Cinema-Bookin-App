import Link from 'next/link';
import type { ReactNode } from 'react';

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="w-60 border-r border-slate-800 bg-slate-900 p-5">
        <Link href="/" className="mb-6 block text-lg font-bold text-amber-400">
          Cinema Admin
        </Link>
        <nav className="flex flex-col gap-2 text-sm text-slate-300">
          <Link href="/admin" className="rounded px-3 py-2 hover:bg-slate-800">
            Overview
          </Link>
          <Link href="/admin/movies" className="rounded px-3 py-2 hover:bg-slate-800">
            Movies
          </Link>
          <Link href="/admin/venues" className="rounded px-3 py-2 hover:bg-slate-800">
            Cinemas &amp; Halls
          </Link>
          <Link href="/admin/showtimes" className="rounded px-3 py-2 hover:bg-slate-800">
            Showtimes
          </Link>
        </nav>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
