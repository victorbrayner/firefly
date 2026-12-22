import { cx } from '../lib';
import type { Fact } from './Facts';
import css from './Figures.module.css';

/* Números em destaque. */
export function Figures({ items, big }: { items: Fact[]; big?: boolean }) {
  return (
    <dl className={cx(css.nums, big && css.big)}>
      {items.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
