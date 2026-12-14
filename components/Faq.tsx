import { FAQ } from '@/lib/site';

export default function Faq() {
  return (
    <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {FAQ.map(({ q, a }) => (
        <details key={q} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
            {q}
            <span
              aria-hidden="true"
              className="text-xl text-muted transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
