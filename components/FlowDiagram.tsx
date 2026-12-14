import { FiArrowRight, FiLock } from 'react-icons/fi';

export type Actor = 0 | 1 | 2;
export type Step = {
  from: Actor;
  to: Actor;
  title: string;
  /** What actually crosses the wire (or happens locally). */
  detail: string;
  /** The step happens outside NoneKnow (for example in a chat app). */
  outside?: boolean;
};

/**
 * A sequence diagram that works without JavaScript or an image: three
 * lifelines, an arrow per step, and a summary of what the server can and
 * can't know. On narrow screens it becomes a plain numbered list.
 */
export default function FlowDiagram({
  actors,
  steps,
  knows,
  never,
}: {
  actors: readonly [string, string, string];
  steps: Step[];
  knows: string;
  never: string;
}) {
  return (
    <figure>
      {/* Wide screens: sequence diagram */}
      <div className="hidden md:block">
        <div className="grid grid-cols-3 text-center text-sm font-medium">
          {actors.map((a, i) => (
            <div key={a} className="px-2">
              <span
                className={`inline-flex min-h-10 items-center gap-2 rounded-lg border px-4 ${
                  i === 1 ? 'border-brand bg-brand-soft text-brand' : 'border-line bg-surface'
                }`}
              >
                {i === 1 && <FiLock className="h-4 w-4" aria-hidden="true" />}
                {a}
              </span>
            </div>
          ))}
        </div>

        <ol className="relative mt-2">
          {/* lifelines */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 grid grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex justify-center">
                <div className={`w-px ${i === 1 ? 'bg-brand/40' : 'bg-line'}`} />
              </div>
            ))}
          </div>

          {steps.map((s, i) => {
            const a = Math.min(s.from, s.to);
            const b = Math.max(s.from, s.to);
            const self = a === b;
            const span = b - a + 1;
            return (
              <li key={s.title} className="relative grid grid-cols-3 py-4">
                <div
                  style={{
                    gridColumn: `${a + 1} / span ${span}`,
                    ...(self
                      ? {}
                      : {
                          marginLeft: `calc(100% / ${span} / 2)`,
                          marginRight: `calc(100% / ${span} / 2)`,
                        }),
                  }}
                  className={self ? 'px-2' : ''}
                >
                  <div
                    className={`relative rounded-lg bg-bg px-3 py-2 text-center ${
                      self ? 'border border-line' : ''
                    }`}
                  >
                    <p className="text-sm font-medium">
                      <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-brand text-xs text-brand-fg">
                        {i + 1}
                      </span>
                      {s.title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-muted">{s.detail}</p>
                  </div>
                  {!self && (
                    <div
                      aria-hidden="true"
                      className={`relative mt-1 h-px ${
                        s.outside ? 'border-t border-dashed border-muted' : 'bg-brand'
                      } ${s.from > s.to ? 'rotate-0' : ''}`}
                    >
                      <span
                        className={`absolute top-1/2 h-2 w-2 -translate-y-1/2 border-brand ${
                          s.from < s.to
                            ? 'right-0 rotate-45 border-r-2 border-t-2'
                            : 'left-0 -rotate-45 border-l-2 border-t-2'
                        }`}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Narrow screens: numbered list */}
      <ol className="space-y-5 md:hidden">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-xs font-semibold text-brand-fg">
              {i + 1}
            </span>
            <div>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                {actors[s.from]}
                {s.from !== s.to && (
                  <>
                    <FiArrowRight className="h-3 w-3" aria-hidden="true" />
                    {actors[s.to]}
                  </>
                )}
                {s.outside && <span>(outside NoneKnow)</span>}
              </p>
              <p className="mt-0.5 font-medium">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{s.detail}</p>
            </div>
          </li>
        ))}
      </ol>

      <figcaption className="mt-8 grid gap-4 sm:grid-cols-2">
        <p className="rounded-lg bg-surface-2 p-4 text-sm">
          <span className="mb-1 block font-medium">The server knows</span>
          <span className="text-muted">{knows}</span>
        </p>
        <p className="rounded-lg bg-brand-soft p-4 text-sm">
          <span className="mb-1 block font-medium text-brand">The server never knows</span>
          <span className="text-muted">{never}</span>
        </p>
      </figcaption>
    </figure>
  );
}
