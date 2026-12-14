/* eslint-disable @next/next/no-img-element */
export default function Logo({ className = 'h-8 w-8' }: { className?: string }) {
  // A tiny static asset; next/image would add nothing at this size.
  return (
    <img
      src="/logo.png"
      alt=""
      width={32}
      height={32}
      className={`${className} rounded-lg`}
    />
  );
}
