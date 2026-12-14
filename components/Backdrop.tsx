'use client';

import { useEffect, useRef } from 'react';

/**
 * A living gradient behind every page, in the logo's cyan, blue and indigo:
 * four glows that roam the screen, a slow aurora sweep, a faint grid, and a
 * soft light that trails the cursor. Everything animates transform or
 * opacity only, so it stays on the GPU. Reduced motion freezes it, and touch
 * screens skip the cursor light.
 */
export default function Backdrop() {
  const light = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = light.current;
    if (!el) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || calm.matches) return;

    let tx = window.innerWidth / 2;
    let ty = window.innerHeight / 3;
    let x = tx;
    let y = ty;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      el.style.opacity = '0.4';
    };
    const tick = () => {
      // Ease toward the pointer so the light trails it.
      x += (tx - x) * 0.07;
      y += (ty - y) * 0.07;
      el.style.transform = `translate3d(${x - 260}px, ${y - 260}px, 0)`;
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div aria-hidden="true" className="backdrop">
      <span className="aurora" />
      <span className="blob blob-a" />
      <span className="blob blob-b" />
      <span className="blob blob-c" />
      <span className="blob blob-d" />
      <span className="grid-lines" />
      <span ref={light} className="cursor-light" />
    </div>
  );
}
