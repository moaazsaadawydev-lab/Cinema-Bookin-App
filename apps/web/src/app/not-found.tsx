import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center p-6 text-center">
      <h1 className="mb-2 text-3xl font-bold text-white">Page Not Found</h1>
      <p className="mb-6 text-sm text-slate-400">The page you requested does not exist.</p>
      <Link href="/" className="text-sm font-semibold text-amber-400 hover:underline">
        Back to Cinema Home
      </Link>
    </main>
  );
}
