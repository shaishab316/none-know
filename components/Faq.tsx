import { FiPlus } from 'react-icons/fi';
import { FAQ } from '@/lib/site';

export default function Faq() {
  return (
    <div className="divide-y divide-line border-y border-line">
      {FAQ.map(({ q, a }) => (
        <details key={q} className="group py-1">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-3 font-medium [&::-webkit-details-marker]:hidden">
            {q}
            <FiPlus
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-45"
            />
          </summary>
          <p className="max-w-prose pb-5 leading-relaxed text-muted">{a}</p>
        </details>
      ))}
    </div>
  );
}
