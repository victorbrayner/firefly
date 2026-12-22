export const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

export const prefersStill = () =>
  typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Faz os elementos entrarem em cascata, vindos de (dx, dy). */
export function cascade(elements: Iterable<Element>, dx: number, dy: number, step = 0) {
  if (prefersStill()) return;
  [...elements].forEach((element, i) =>
    element.animate(
      [
        { opacity: 0, transform: `translate(${dx}px, ${dy}px)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 300, delay: Math.min(i, 12) * step, easing: EASE, fill: 'backwards' }
    )
  );
}

export function unfold(element: Element | null) {
  if (!element || prefersStill()) return;
  element.animate(
    [
      { opacity: 0, transform: 'translateY(-8px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 240, easing: EASE }
  );
}

/* Uma luz voa do horário escolhido até a barra com o resumo. */
export function flySpark(from: Element, to: HTMLElement, bar: HTMLElement) {
  if (prefersStill()) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  // A barra pode ainda estar subindo: usa a posição final dela.
  const end = {
    x: b.left + b.width / 2,
    y: innerHeight - bar.offsetHeight + to.offsetTop + to.offsetHeight / 2,
  };
  const start = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  const light = document.createElement('i');
  light.className = 'spark';
  document.body.append(light);
  const at = (x: number, y: number, scale: number) => ({
    transform: `translate(${x}px, ${y}px) scale(${scale})`,
  });
  const lift = Math.min(start.y, end.y) - 36;
  to.animate([{ opacity: 0 }, { opacity: 0, offset: 0.95 }, { opacity: 1 }], { duration: 620 });
  light
    .animate(
      [
        at(start.x, start.y, 0.6),
        { ...at((start.x * 2 + end.x) / 3, lift, 1.3), offset: 0.35 },
        at(end.x, end.y, 1),
      ],
      { duration: 620, easing: 'ease-in-out' }
    )
    .finished.catch(() => {})
    .finally(() => light.remove());
}
