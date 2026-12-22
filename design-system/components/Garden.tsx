'use client';

import css from './Garden.module.css';

type Layer = 'far' | 'near' | 'ground';
const SEEDS: Record<Layer, number> = { far: 7, near: 23, ground: 41 };
const TILE = 1200;
const BLADES = 150;
const drawn = new Map<string, string>();

/* Grama desenhada por código. É um azulejo de tamanho fixo que se repete: em telas largas
   aparecem mais folhas, e nenhuma é esticada ou cortada. */
function blades(layer: Layer, height: number): string {
  const key = layer + height;
  const cached = drawn.get(key);
  if (cached) return cached;
  let n = SEEDS[layer];
  const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const f = (v: number) => v.toFixed(1);
  let d = '';
  for (let i = 0; i < BLADES; i++) {
    const x = ((i + random()) / BLADES) * TILE;
    const h = height * (0.3 + random() ** 1.6 * 0.68);
    const lean = (random() - 0.5) * 30;
    const w = 5 + random() * 5;
    // As folhas da borda são repetidas do outro lado para a emenda não aparecer.
    const copies = [0];
    if (x < 40) copies.push(TILE);
    if (x > TILE - 40) copies.push(-TILE);
    copies.forEach((shift) => {
      const c = x + shift;
      d += `M${f(c - w)} ${height}Q${f(c)} ${f(height - h * 0.5)} ${f(c + lean)} ${f(height - h)}Q${f(c + w * 0.8)} ${f(height - h * 0.4)} ${f(c + w)} ${height}Z`;
    });
  }
  drawn.set(key, d);
  return d;
}

export function Grass({ layer, height }: { layer: Layer; height: number }) {
  const id = `grass-${layer}-${height}`;
  return (
    <svg
      className={`${css.grass} ${css[layer]}`}
      data-ui="grass"
      data-layer={layer}
      width="100%"
      height={height}
      aria-hidden="true"
    >
      <defs>
        <pattern id={id} width={TILE} height={height} patternUnits="userSpaceOnUse">
          <path d={blades(layer, height)} suppressHydrationWarning />
        </pattern>
      </defs>
      <rect width="100%" height={height} fill={`url(#${id})`} />
    </svg>
  );
}

/* Dez vaga-lumes por jardim. Os seis primeiros já cobrem a largura: são os do celular. */
const FLIES = [
  [4, 20],
  [27, 46],
  [46, 14],
  [71, 40],
  [95, 12],
  [59, 58],
  [16, 62],
  [37, 28],
  [82, 60],
  [53, 36],
] as const;

export const Fireflies = () => (
  <div className={css.flies} data-ui="flies" aria-hidden="true">
    {FLIES.map(([x, y], i) => (
      <i
        key={x}
        style={{
          left: `${x}%`,
          top: y,
          animationDuration: `${11 + (i % 4) * 2}s, ${(4 + (i % 3) * 0.9).toFixed(1)}s`,
          animationDelay: `${(-i * 2.3).toFixed(1)}s, ${(-i * 1.1).toFixed(1)}s`,
        }}
      />
    ))}
  </div>
);
