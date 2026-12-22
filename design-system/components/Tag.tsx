import type { ReactNode } from 'react';
import { cx } from '../lib';
import css from './Tag.module.css';

/* Premium tem contorno âmbar e preço no texto: nunca só a cor. */
export function Tag({ premium, children }: { premium?: boolean; children: ReactNode }) {
  return (
    <span data-ui="tag" className={cx(css.tag, premium && css.premium)}>
      {children}
    </span>
  );
}
