import type { ComponentPropsWithoutRef, ElementType } from 'react';
import css from './Wordmark.module.css';

export const FireflyMark = () => (
  <svg viewBox="0 0 32 24" data-firefly="">
    <ellipse cx="8" cy="10" rx="8" ry="3.8" transform="rotate(32 8 10)" />
    <ellipse cx="24" cy="10" rx="8" ry="3.8" transform="rotate(-32 24 10)" />
    <circle cx="16" cy="18" r="4.4" />
  </svg>
);

/* Assinatura: o pingo do "i" é o vaga-lume. */
export const Wordmark = () => (
  <>
    <span className={css.wordmark} aria-hidden="true" data-sweep="" data-wordmark="">
      F
      <span className={css.wmI}>
        ı<FireflyMark />
      </span>
      refly
    </span>
    <span className="sr-only">Firefly</span>
  </>
);

/* Logotipo como link. */
export function Brand<T extends ElementType = 'a'>({
  as,
  ...rest
}: { as?: T } & Omit<ComponentPropsWithoutRef<T>, 'as' | 'children' | 'className'>) {
  const Component: ElementType = as ?? 'a';
  return (
    <Component {...rest} className={css.brand}>
      <Wordmark />
    </Component>
  );
}
