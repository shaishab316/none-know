export default function Logo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--brand)" />
      <circle cx="16" cy="13.5" r="4.6" fill="var(--brand-fg)" />
      <path d="M13.6 16.5h4.8l1.6 8h-8l1.6-8Z" fill="var(--brand-fg)" />
    </svg>
  );
}
