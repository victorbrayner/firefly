'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { cascade, EASE, flySpark, prefersStill } from 'design-system';

type Picked = { filter: string; hours: number; day: number | null; slot: number | null };

/* Cada animação responde a um gesto: os horários entram do lado para onde a pessoa andou no
   tempo, e uma luz voa do horário escolhido até a barra. */
export function usePickerMotion(ref: RefObject<HTMLElement | null>, picked: Picked) {
  const last = useRef<Picked | null>(null);
  const { filter, hours, day, slot } = picked;
  useLayoutEffect(() => {
    const old = last.current;
    last.current = { filter, hours, day, slot };
    const root = ref.current;
    if (!old || !root || prefersStill()) return;

    const slots = root.querySelectorAll('[data-ui="slot"]');
    if (old.filter !== filter || old.hours !== hours) cascade(slots, 0, 10, 24);
    else if (old.day !== day) cascade(slots, 16 * Math.sign((day ?? 0) - (old.day ?? 0)), 0, 28);

    const bar = document.querySelector<HTMLElement>('[data-ui="pickbar"]');
    if (!slot || old.slot === slot || !bar) return;
    if (old.slot) cascade(bar.querySelectorAll('strong, div span'), 0, 6, 30);
    else
      bar.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], {
        duration: 320,
        easing: EASE,
      });
    const chosen = root.querySelector('[data-ui="slot"][aria-pressed="true"]');
    const light = bar.querySelector<HTMLElement>('[data-ui="pickLight"]');
    chosen?.animate([{ transform: 'scale(0.94)' }, { transform: 'none' }], {
      duration: 280,
      easing: EASE,
    });
    if (chosen && light) flySpark(chosen, light, bar);
  }, [ref, filter, hours, day, slot]);
}
