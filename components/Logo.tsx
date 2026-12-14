export default function Logo({ className = 'h-7 w-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--brand)" />
      <path
        d="M16 6.5 8.5 9.6v5.6c0 4.5 3.1 8.1 7.5 9.8 4.4-1.7 7.5-5.3 7.5-9.8V9.6L16 6.5Z"
        fill="var(--brand-fg)"
      />
      <path
        d="M16 11.5c-1.3 1.4-2.6 2.6-2.6 4.3a2.6 2.6 0 0 0 5.2 0c0-1.7-1.3-2.9-2.6-4.3Z"
        fill="var(--brand)"
      />
    </svg>
  );
}
