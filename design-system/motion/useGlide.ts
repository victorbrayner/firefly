'use client';

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { EASE, prefersStill } from './index';

type Rect = { x: number; y: number; w: number; h: number };

/* A marca de seleção (o ::before do item com aria-pressed) desliza até a nova opção. Quando
   `group` muda, os itens são outros e ela só aparece no lugar. */
export function useGlide(ref: RefObject<HTMLElement | null>, group: unknown = null) {
  const last = useRef<{ rect: Rect; group: unknown } | null>(null);
  useLayoutEffect(() => {
    const box = ref.current;
    const on = box?.querySelector('[aria-pressed="true"]');
    if (!box || !on) {
      last.current = null;
      return;
    }
    const a = box.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    const rect = { x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
    const old = last.current;
    last.current = { rect, group };
    if (!old || old.group !== group || prefersStill()) return;
    if (old.rect.x === rect.x && old.rect.y === rect.y) return;
    const from = old.rect;
    on.animate(
      [
        {
          transformOrigin: '0 0',
          transform: `translate(${from.x - rect.x}px, ${from.y - rect.y}px) scale(${from.w / rect.w}, ${from.h / rect.h})`,
        },
        { transformOrigin: '0 0', transform: 'none' },
      ],
      { duration: 320, easing: EASE, pseudoElement: '::before' }
    );
  });
}
