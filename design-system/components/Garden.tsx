'use client';

import { useId } from 'react';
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
  // Próprio de cada grama: um desenho repetido teria as cores do primeiro da página.
  const id = useId();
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

/* Grama na base de um bloco, que precisa de `position: relative` e `isolation: isolate`. */
export const GrassBed = () => (
  <div className={css.bed} aria-hidden="true">
    <Grass layer="far" height={132} />
    <Grass layer="near" height={84} />
    <div className={css.bedLights} data-tone="night">
      <i />
      <i />
      <i />
    </div>
  </div>
);

/* Folhas altas, com um vaga-lume na ponta da maior. */
export const TallGrass = () => (
  <svg
    className={css.tall}
    data-ui="tallGrass"
    viewBox="0 0 336 350"
    preserveAspectRatio="xMinYMax meet"
    aria-hidden="true"
  >
    <path d="M20 350Q26 200 74 96Q46 220 42 350ZM66 350Q80 170 168 40Q104 200 92 350ZM128 350Q134 240 118 150Q158 240 152 350ZM176 350Q200 230 268 158Q214 250 200 350ZM230 350Q236 280 226 226Q256 280 252 350ZM274 350Q288 270 326 236Q298 290 294 350Z" />
    <circle cx="168" cy="38" r="6" />
  </svg>
);
