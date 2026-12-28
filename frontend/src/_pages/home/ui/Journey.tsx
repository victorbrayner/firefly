import Image from 'next/image';
import { TrailArt, type TrailArtName } from 'design-system';
import css from './journey.module.css';
import photo from './victor.jpg';

const AUDIENCE: [text: string, art: TrailArtName][] = [
  ['vem de outra área e quer conhecer TI', 'bridge'],
  ['já começou a estudar, mas se perde com tanto conteúdo na internet', 'tangle'],
  ['está começando como dev e quer conversar sobre o dia a dia', 'code'],
  ['só tem curiosidade, e tudo bem', 'question'],
];

/* No celular, o rastro desce de um desenho para o próximo e o último chega à foto. */
const Thread = ({ last }: { last: boolean }) => (
  <svg
    className={css.thread}
    viewBox={last ? '0 0 358 64' : '0 0 112 52'}
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <path
      vectorEffect="non-scaling-stroke"
      d={last ? 'M56 4C56 50 179 10 179 60' : 'M56 4C74 18 38 34 56 48'}
    />
  </svg>
);

/* De cada ponto de partida sai um rastro, e todos chegam ao Victor. */
export const Journey = () => (
  <section
    className={css.journey}
    data-tone="night"
    data-bleed=""
    data-ground=""
    aria-labelledby="h-for"
  >
    <h2 id="h-for">A mentoria é para você que</h2>
    <ul>
      {AUDIENCE.map(([text, art], i) => (
        <li key={art}>
          <TrailArt name={art} />
          <p>{text}</p>
          <Thread last={i === AUDIENCE.length - 1} />
        </li>
      ))}
    </ul>
    <svg className={css.roads} viewBox="0 0 1120 212" aria-hidden="true">
      {/* O vaga-lume segue este primeiro: o mesmo caminho está em .fly. */}
      <path d="M134 6C134 130 330 104 520 112C640 117 720 118 800 132C890 148 950 160 950 206" />
      <path d="M418 6C418 70 450 109 520 112" />
      <path d="M702 6C702 80 730 120 800 132" />
      <path d="M986 6C986 90 950 130 950 206" />
      <circle className={css.fly} r="6" />
    </svg>
    <div className={css.meet}>
      <div>
        <h2>Prazer, eu sou Victor</h2>
        <p>
          Sou instrutor de programação e desenvolvedor web. Me apaixonei por educação durante a
          minha jornada e quero trazer cada vez mais pessoas para a área, sempre de forma sincera,
          mostrando o que realmente acontece nos bastidores, sem falsas promessas.
        </p>
        <dl>
          <div>
            <dt>Ensino programação desde</dt>
            <dd>2014</dd>
          </div>
          <div>
            <dt>Desenvolvo para a web desde</dt>
            <dd>2019</dd>
          </div>
        </dl>
      </div>
      <Image src={photo} unoptimized alt="Victor sorrindo, com um microfone à frente" />
    </div>
  </section>
);
