import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cx } from '../lib';
import css from './Panel.module.css';
import { TrailArt, type TrailArtName } from './TrailArt';

type PanelProps = ComponentPropsWithoutRef<'section'> & { [data: `data-${string}`]: string } & {
  as?: 'section' | 'aside' | 'div';
  tone?: 'night' | 'spotlight';
  // Conteúdo solto, alinhado à esquerda, com mais respiro.
  roomy?: boolean;
};

export function Panel({ as: Component = 'section', tone, roomy, className, ...rest }: PanelProps) {
  return (
    <Component
      {...rest}
      data-ui="panel"
      data-tone={tone}
      className={cx(css.panel, roomy && css.empty, className)}
    />
  );
}

/* Aviso com desenho feito pelo rastro do vaga-lume. */
export function ArtPanel({ art, children }: { art: TrailArtName; children: ReactNode }) {
  return (
    <div data-ui="panel" className={cx(css.panel, css.empty, css.withArt)}>
      <div className={css.artTile} data-tone="night">
        <TrailArt name={art} />
      </div>
      <div className={css.emptyText}>{children}</div>
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <div className={css.note}>{children}</div>;
}
