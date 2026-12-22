import type { ReactNode } from 'react';
import { Fireflies, Grass } from 'design-system';
import css from './garden-hero.module.css';

type Props = {
  text: ReactNode;
  // Painel que brota do chão, com a mesma cor da silhueta da grama.
  panel: ReactNode;
  // Chegada: tudo centrado, em uma coluna.
  arrival?: boolean;
  // Faixa logo abaixo, no mesmo jardim.
  children?: ReactNode;
};

export function GardenHero({ text, panel, arrival, children }: Props) {
  return (
    <div data-scene="">
      <section
        className={arrival ? `${css.hero} ${css.arrive}` : css.hero}
        data-ui={arrival ? 'arrive' : 'hero'}
      >
        <Grass layer="far" height={132} />
        <Grass layer="near" height={84} />
        <div className={arrival ? `${css.heroText} ${css.done}` : css.heroText}>{text}</div>
        <div className={css.next} data-tone="night">
          <Fireflies />
          {panel}
        </div>
      </section>
      <div className={css.dusk} data-tone="night" data-bleed="" aria-hidden="true">
        {!arrival && <Grass layer="ground" height={72} />}
        <Fireflies />
      </div>
      {children}
    </div>
  );
}

export const Lead = ({ children }: { children: ReactNode }) => (
  <p className={css.lead}>{children}</p>
);
