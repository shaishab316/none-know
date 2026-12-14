/** Shown instantly while the next page renders, so a click always responds. */
export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="mx-auto max-w-5xl animate-pulse px-5 pt-16 sm:px-8"
    >
      <div className="h-10 w-3/4 max-w-md rounded-lg bg-surface-2" />
      <div className="mt-6 h-5 w-1/2 max-w-sm rounded bg-surface-2" />
      <div className="mt-12 h-72 max-w-xl rounded-2xl border border-line bg-surface" />
    </div>
  );
}
