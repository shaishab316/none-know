import type { IconType } from 'react-icons';

/** Centered card used by every single-task screen (read, send, inbox). */
export function Panel({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <main
      className={`mx-auto flex min-h-[70vh] items-center justify-center px-5 py-8 ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
    >
      <div className="fade w-full rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_30px_rgba(15,23,42,0.04)] sm:p-8">
        {children}
      </div>
    </main>
  );
}

const TONES = {
  brand: 'bg-brand-soft text-brand',
  danger: 'bg-danger-soft text-danger',
} as const;

/** Icon, title and one line of text: the whole message of a status screen. */
export function Status({
  icon: Icon,
  tone = 'brand',
  title,
  children,
}: {
  icon: IconType;
  tone?: keyof typeof TONES;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="text-center">
      <span
        className={`mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full ${TONES[tone]}`}
      >
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {children && <div className="mt-3 leading-relaxed text-muted">{children}</div>}
    </div>
  );
}

export const primaryBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-brand px-6 font-semibold text-brand-fg hover:bg-brand-hover';
export const ghostBtn =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line px-6 font-medium hover:bg-surface-2';
