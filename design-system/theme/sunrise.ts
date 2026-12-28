/* Trocar o tema é um amanhecer (ou anoitecer) no fundo da página: o céu passa atrás do texto, dos
   cartões e do jardim, que mudam de cor aos poucos na frente dele. Nada é redesenhado.
   Os estilos do movimento estão em styles/motion.css. */
import { colorNames, tokens } from '../tokens';

/* Do dia (perto do horizonte) para a noite (no alto): cor e posição no degradê. */
const SKY: [color: string, at: number][] = [
  [tokens.color.light.bg, 0],
  ['#ffdc85', 0.14],
  ['#ffbe3c', 0.3],
  ['#f3912b', 0.44],
  ['#d9541e', 0.57],
  ['#8f2f1c', 0.71],
  ['#451c1a', 0.85],
  [tokens.color.dark.bg, 1],
];
const TOTAL_MS = 1500;
const CURVE = [0.45, 0.05, 0.55, 0.95] as const;
const FLIP_MS = 160; // igual ao --flip de styles/motion.css
const FLIP_AT = 0.57; // ponto do degradê em que texto claro e escuro se leem igualmente bem
const SWEEP_MS = 340;

type Name = 'sweep' | 'flip' | 'flip-line';
type Styled = HTMLElement | SVGElement;
type Part = { el: Styled; box: DOMRect; name: Name; ink?: string };
type Running = { moves: Animation[]; schedule: (rising: boolean, now: number) => void };

let running: Running | null = null;
let registered = false;

/* Registradas como cor, as variáveis podem ser animadas. */
function registerColors() {
  if (registered || !window.CSS?.registerProperty) return;
  registered = true;
  const register = (name: string, syntax: string, initialValue: string) => {
    try {
      CSS.registerProperty({ name, syntax, inherits: true, initialValue });
    } catch {
      /* já registrada */
    }
  };
  colorNames.forEach((name) => register(`--${name}`, '<color>', 'transparent'));
  register('--day', '<number>', '0');
}

export function sunrise(rising: boolean, swap: () => void) {
  registerColors();
  if (running) {
    // Mudou de ideia no meio do caminho: o sol volta de onde está.
    running.schedule(rising, Number(running.moves[0].currentTime));
    swap();
    running.moves.forEach((move) => move.reverse());
    return;
  }
  const next = start();
  if (!next) return swap();
  running = next;
  next.schedule(rising, rising ? 0 : TOTAL_MS);
  document.documentElement.dataset.fading = '';
  swap();
  if (!rising) next.moves.forEach((move) => move.reverse());
}

/* Nestes a luz atravessa: a versão do dia e a da noite ficam uma sobre a outra, e uma máscara
   com a borda suave descobre uma enquanto esconde a outra. */
function sweepTwin(el: Styled) {
  const twin = el.cloneNode(true) as Styled;
  el.classList.add('sweep');
  twin.classList.add('sweep', 'twin');
  twin.setAttribute('aria-hidden', 'true');
  twin.tabIndex = -1;
  ['href', 'id', 'data-wordmark', 'data-theme-option'].forEach((name) =>
    twin.removeAttribute(name)
  );
  el.after(twin);
  const a = el.getBoundingClientRect();
  Object.assign(twin.style, { left: 0, top: 0, width: `${a.width}px`, height: `${a.height}px` });
  const b = twin.getBoundingClientRect();
  Object.assign(twin.style, { left: `${a.left - b.left}px`, top: `${a.top - b.top}px` });
  // Guarda a aparência do tema que está saindo; chamada antes de cada troca.
  const keep = () => {
    const css = getComputedStyle(el);
    colorNames.forEach((n) => twin.style.setProperty(`--${n}`, css.getPropertyValue(`--${n}`)));
    twin.style.color = css.color;
    if (el.ariaPressed) twin.ariaPressed = el.ariaPressed;
  };
  return { twin, keep };
}

/* Os elementos que mudam de cor por conta própria: o mais externo que pinta alguma coisa (texto,
   fundo ou desenho). O que está dentro dele acompanha. Só os que estão à vista. */
function paintedParts(app: Element): Part[] {
  const parts: Part[] = [];
  const root = getComputedStyle(document.documentElement);
  const inks = ['fg', 'soft'].map((name) => [name, root.getPropertyValue(`--${name}`)]);
  const walk = (el: Styled) => {
    const box = el.getBoundingClientRect();
    if (box.height && (box.bottom < -40 || box.top > innerHeight + 40)) return;
    const css = getComputedStyle(el);
    const paints =
      el.tagName === 'svg' ||
      el.matches('[data-theme-option]') || // o fundo só aparece depois do clique
      !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(css.backgroundColor) ||
      [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent?.trim());
    if (!paints && parseFloat(css.borderTopWidth) + parseFloat(css.borderRightWidth) > 0)
      parts.push({ el, box, name: 'flip-line' });
    if (!paints) return [...el.children].forEach((child) => walk(child as Styled));
    if (el.matches('[data-sweep]')) return void parts.push({ el, box, name: 'sweep' });
    // A cor do texto costuma vir do body, que vira de uma vez: aqui ela passa a ser do elemento.
    const parent = el.parentElement;
    const inherited = parent && css.color === getComputedStyle(parent).color;
    const ink = inherited ? inks.find(([, value]) => value === css.color)?.[0] : undefined;
    parts.push({ el, box, name: 'flip', ink });
  };
  walk(app as Styled);
  return parts;
}

/* Em que instante o movimento chega a uma fração do caminho (o inverso da curva acima). */
function timeAt(progress: number) {
  const [x1, y1, x2, y2] = CURVE;
  const curve = (u: number, a: number, b: number) =>
    3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u ** 2 * b + u ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (curve(mid, y1, y2) < progress) lo = mid;
    else hi = mid;
  }
  return curve(lo, x1, x2) * TOTAL_MS;
}

function start(): Running | null {
  const w = innerWidth;
  const h = innerHeight;
  const app = document.querySelector('[data-app]');
  const button = document.querySelector('[data-theme-option="light"]')?.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!app || !button || !ctx) return null;
  const sun = { x: button.left + button.width / 2, y: button.top + button.height / 2 };

  // Um céu mais alto que a janela, em arco, que sobe inteiro: começa na noite e termina no dia.
  const depth = w / 2; // centro do arco, abaixo da borda de baixo
  const day = Math.hypot(w / 2, h + depth);
  const glow = h * 1.1;
  const height = day + glow - depth + h;

  const sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  const disc = document.createElement('div');
  disc.className = 'disc';
  canvas.className = 'air';
  sky.append(canvas, disc);
  // Pintado em um quarto do tamanho e esticado: o degradê não tem detalhe a perder e gasta
  // bem menos memória de vídeo no celular.
  const k = 1 / 4;
  canvas.width = Math.ceil(w * k);
  canvas.height = Math.ceil(height * k);
  canvas.style.height = `${height}px`;
  const cx = (w / 2) * k;
  const cy = (height + depth) * k;
  const fill = ctx.createRadialGradient(cx, cy, day * k, cx, cy, (day + glow) * k);
  SKY.forEach(([color, at]) => fill.addColorStop(at, color));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  document.body.append(sky);

  // O sol sobe quase reto e só depois se inclina até o botão, onde encolhe e some no ícone.
  const from = { x: w / 2, y: h + 80 };
  const bend = { x: w / 2, y: sun.y + (h - sun.y) * 0.1 };
  const at = (t: number, axis: 'x' | 'y') =>
    (1 - t) ** 2 * from[axis] + 2 * (1 - t) * t * bend[axis] + t ** 2 * sun[axis];
  const path = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30;
    return {
      transform: `translate(${at(t, 'x')}px, ${at(t, 'y')}px) scale(${1 - 0.75 * t ** 3})`,
      opacity: t > 0.9 ? (1 - t) * 10 : 1,
    };
  });
  const timing: KeyframeAnimationOptions = {
    duration: TOTAL_MS,
    easing: `cubic-bezier(${CURVE.join(',')})`,
    fill: 'both',
  };
  const moves = [
    canvas.animate({ transform: ['none', `translateY(${h - height}px)`] }, timing),
    disc.animate(path, timing),
  ];

  // Quando a cor de virada do céu passa por um ponto da tela, contando a partir da noite.
  const ring = day + glow * FLIP_AT;
  const passes = (x: number, y: number) => {
    const up = height + depth - y - Math.sqrt(Math.max(0, ring ** 2 - (x - w / 2) ** 2));
    return timeAt(Math.min(1, Math.max(0, up / (height - h))));
  };
  const garden = document.querySelector('[data-ui="hero"]')?.getBoundingClientRect().bottom ?? h;
  const parts = paintedParts(app).map((part) => {
    const { el, box } = part;
    // Grama, painel e chão são uma silhueta só: viram juntos.
    const y =
      el.closest('[data-scene]') && el.matches('[data-ui="grass"], [data-tone="night"]')
        ? garden - 48
        : box.top + box.height / 2;
    return { ...part, at: passes(box.left + box.width / 2, y) };
  });
  const flipped = parts.filter((part) => part.name !== 'sweep');
  const swept = parts
    .filter((part) => part.name === 'sweep')
    .map((part) => ({ ...part, ...sweepTwin(part.el) }));
  swept.forEach(({ box, at: passAt, el, twin }) => {
    const edge = (ms: number) => Math.min(1, Math.max(0, (passAt + ms) / TOTAL_MS));
    const frames = [
      { '--day': 0, offset: 0 },
      { '--day': 0, offset: edge(-SWEEP_MS / 2) },
      { '--day': 1, offset: edge(SWEEP_MS / 2) },
      { '--day': 1, offset: 1 },
    ];
    // O dia entra pelo lado de onde vem o sol, um pouco de baixo.
    const side = box.left + box.width / 2 <= w / 2 + 1 ? '-70deg' : '70deg';
    [el, twin].forEach((e) => {
      e.style.setProperty('--sun-from', side);
      moves.push(e.animate(frames, { duration: TOTAL_MS, fill: 'both' }));
    });
  });
  flipped.forEach(({ el, name, ink }) => {
    el.classList.add(name);
    if (ink) el.style.color = `var(--${ink})`;
  });

  const schedule = (rising: boolean, now: number) => {
    swept.forEach((part) => part.keep());
    flipped.forEach(({ el, at: passAt }) => {
      const wait = (rising ? passAt - now : now - passAt) - FLIP_MS / 2;
      const last = TOTAL_MS - FLIP_MS - 20;
      el.style.setProperty('--wait', `${Math.min(last, Math.max(-FLIP_MS / 2, wait))}ms`);
    });
  };

  moves[0].onfinish = () => {
    sky.remove();
    running = null;
    delete document.documentElement.dataset.fading;
    moves.forEach((move) => move.cancel());
    swept.forEach(({ el, twin }) => {
      twin.remove();
      el.classList.remove('sweep');
      el.style.removeProperty('--sun-from');
    });
    flipped.forEach(({ el, name, ink }) => {
      el.classList.remove(name);
      el.style.removeProperty('--wait');
      if (ink) el.style.color = '';
    });
  };
  return { moves, schedule };
}
