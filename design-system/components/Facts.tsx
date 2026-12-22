import type { ReactNode } from 'react';
import { cx } from '../lib';
import css from './Facts.module.css';

export type Fact = { label: string; value: ReactNode };

export function Facts({ items, struck }: { items: Fact[]; struck?: boolean }) {
  return (
    <dl data-ui="facts" className={cx(css.facts, struck && css.struck)}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
