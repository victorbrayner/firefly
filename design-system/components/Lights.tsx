'use client';

import { useLayoutEffect, useRef } from 'react';
import { flyAndLand } from '../motion/flight';
import css from './Lights.module.css';

/* Disponibilidade ao vivo: a mesma luz da marca, piscando. */
export const Pulse = () => <i className={css.pulse} aria-hidden="true" />;

let landed = false;

/* Ponto final do título. Na primeira visita, o vaga-lume sai do logotipo e pousa nele. */
export function FinalStop() {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const stop = ref.current;
    const logo = document.querySelector<SVGElement>('[data-wordmark] [data-firefly]');
    const from = logo?.querySelector('circle');
    if (landed || !stop || !logo || !from) {
      delete root.dataset.awaiting;
      return;
    }
    const cancel = flyAndLand({
      from,
      to: stop,
      target: stop,
      wait: 600,
      ms: 2000,
      onStart: () => {
        landed = true;
        logo.style.opacity = '0';
      },
      onLand: () => {
        // O pingo do logotipo acende de novo.
        logo.style.opacity = '';
        logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
      },
    });
    delete root.dataset.awaiting;
    return () => {
      cancel();
      logo.style.opacity = '';
    };
  }, []);
  return <i ref={ref} className={css.stop} aria-hidden="true" />;
}
