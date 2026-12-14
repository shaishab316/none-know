import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-muted">That page doesn’t exist.</p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-brand px-5 font-semibold text-brand-fg hover:bg-brand-hover"
      >
        Create a secret link
      </Link>
    </main>
  );
}
