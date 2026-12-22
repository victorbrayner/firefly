'use client';

import { useLayoutEffect, useRef } from 'react';
import { flyAndLand } from '../motion/flight';
import { prefersStill } from '../motion';
import css from './CheckMark.module.css';

const arrived = new Set<string>();

/* Sinal de "marcado". Com `arrival`, o vaga-lume sai da última etapa e pousa aqui, uma vez por
   identificador. */
export function CheckMark({ arrival }: { arrival?: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const mark = ref.current;
    const from = document.querySelector('[data-steps-dot]');
    const core = mark?.querySelector('[data-core]');
    if (!arrival || !mark || !core || !from || arrived.has(arrival) || prefersStill()) return;
    mark.classList.add(css.waiting);
    const cancel = flyAndLand({
      from,
      to: core,
      target: mark,
      wait: 750, // o ponto termina de andar até "Pronto"
      ms: 1200,
      onStart: () => arrived.add(arrival),
      onLand: () => mark.classList.replace(css.waiting, css.landed),
    });
    return () => {
      cancel();
      mark.classList.remove(css.waiting);
    };
  }, [arrival]);
  return (
    <svg ref={ref} className={css.check} viewBox="0 0 64 64" aria-hidden="true">
      <circle className={css.halo} cx="32" cy="32" r="30" />
      <circle className={css.core} data-core="" cx="32" cy="32" r="22" />
      <path d="M22 33l7 7 13-15" pathLength="1" />
    </svg>
  );
}
