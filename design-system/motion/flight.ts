import { prefersStill } from './index';

const DOT = 8.8; // largura do ponto no desenho do logotipo
let current: HTMLElement | null = null;

type Flight = {
  from: Element;
  to: Element;
  // Fica escondido até o pouso.
  target: HTMLElement | SVGElement;
  wait: number;
  ms: number;
  onStart?: () => void;
  onLand?: () => void;
};

const finished = (animation: Animation) => animation.finished.catch(() => undefined);

/* O vaga-lume do logotipo voa até um ponto da tela e vira aquele ponto.
   Devolve como cancelar. */
export function flyAndLand({ from, to, target, wait, ms, onStart, onLand }: Flight): () => void {
  const mark = document.querySelector('[data-wordmark] [data-firefly]');
  if (prefersStill() || !mark) return () => {};
  let canceled = false;
  let flyer: HTMLElement | null = null;
  const stop = () => {
    canceled = true;
    flyer?.remove();
    target.style.visibility = '';
  };
  target.style.visibility = 'hidden';

  const run = async () => {
    // Espera as fontes e a entrada da tela, senão o ponto de pouso muda no meio do voo.
    await Promise.all([document.fonts.ready, new Promise((done) => setTimeout(done, wait))]);
    if (canceled) return;
    const dot = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.left + scrollX + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width };
    };
    const a = dot(from);
    const b = dot(to);
    const c1 = { x: a.x + (b.x - a.x) * 0.5, y: a.y - 24 };
    const c2 = { x: Math.min(b.x + 110, innerWidth - 40), y: a.y + (b.y - a.y) * 0.25 };
    const curve = (t: number, k: 'x' | 'y') =>
      (1 - t) ** 3 * a[k] +
      3 * (1 - t) ** 2 * t * c1[k] +
      3 * (1 - t) * t ** 2 * c2[k] +
      t ** 3 * b[k];
    // Cresce só na chegada: um ponto grande não pousaria, cairia.
    const size = (e: number) => a.w + (b.w - a.w) * (b.w > a.w * 2 ? e ** 5 : e);
    const frames = Array.from({ length: 41 }, (_, i) => {
      const t = i / 40;
      const e = t * t * (3 - 2 * t);
      const wobble = Math.sin(t * Math.PI * 5) * 9 * Math.sin(t * Math.PI);
      return {
        transform: `translate(${curve(e, 'x')}px, ${curve(e, 'y') + wobble}px) scale(${size(e) / DOT})`,
      };
    });
    current?.remove();
    flyer = document.createElement('div');
    current = flyer;
    flyer.className = 'flyer';
    flyer.append(mark.cloneNode(true));
    document.body.append(flyer);
    onStart?.();
    await finished(flyer.animate(frames, { duration: ms, fill: 'forwards' }));
    if (canceled) return;
    // Pousou: recolhe as asas e o destino assume o lugar dele.
    target.style.visibility = '';
    flyer.classList.add('resting');
    onLand?.();
    await finished(
      flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' })
    );
    flyer.remove();
  };
  void run();
  return stop;
}
