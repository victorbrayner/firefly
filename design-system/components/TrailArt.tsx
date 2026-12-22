import type { ReactNode } from 'react';
import css from './TrailArt.module.css';

type Art = { path: string; light: [number, number]; extra?: ReactNode };
const line = css.artLine;

/* Desenhos feitos pelo rastro do vaga-lume. */
const ARTS = {
  // de uma área para outra
  bridge: {
    path: 'M30 70C36 14 104 4 128 52',
    light: [130, 60],
    extra: (
      <>
        <circle className={line} cx="28" cy="78" r="8" />
        <circle className={line} cx="130" cy="60" r="20" />
      </>
    ),
  },
  tangle: {
    path: 'M14 60C34 6 84 14 74 50S26 84 40 44 104 12 102 52 58 88 66 56 118 40 144 26',
    light: [146, 25],
  },
  code: { path: 'M50 22L22 48L50 74M94 16L68 80M112 22L140 48L112 74', light: [112, 74] },
  question: { path: 'M54 34C54 4 108 4 108 34C108 54 80 48 80 68', light: [80, 85] },
  // uma página de calendário com um dia aceso
  calendar: { path: 'M40 22H120V84H40ZM40 40H120', light: [101, 62] },
  // uma volta de relógio que ainda não fechou
  clock: {
    path: 'M80 14A34 34 0 1 1 46 48',
    light: [46, 48],
    extra: <path className={line} d="M80 28V48L94 56" />,
  },
  pause: { path: 'M56 18H72V78H56ZM88 78V18H104V78Z', light: [104, 78] },
  // ampulheta no fim
  hourglass: { path: 'M54 14H106L54 82H106L54 14', light: [80, 74] },
  // a agenda descansando
  moon: { path: 'M92 14A35 35 0 1 0 114 62A30 30 0 0 1 92 14', light: [120, 28] },
} satisfies Record<string, Art>;

export type TrailArtName = keyof typeof ARTS;

export function TrailArt({ name }: { name: TrailArtName }) {
  const { path, light, extra }: Art = ARTS[name];
  const [cx, cy] = light;
  return (
    <svg className={css.art} data-ui="art" viewBox="0 0 160 96" aria-hidden="true">
      {extra}
      <path className={css.artTrail} data-ui="artTrail" d={path} />
      <circle className={css.artHalo} cx={cx} cy={cy} r="10" />
      <circle className={css.artLight} cx={cx} cy={cy} r="5" />
    </svg>
  );
}
