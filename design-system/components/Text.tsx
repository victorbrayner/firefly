import type { ComponentPropsWithoutRef } from 'react';
import { cx } from '../lib';
import css from './Text.module.css';

type P = ComponentPropsWithoutRef<'p'>;

export const Muted = (props: P) => <p {...props} className={css.muted} />;
export const Subtitle = (props: P) => <p {...props} data-ui="sub" className={css.sub} />;
export const Hint = (props: P) => <p {...props} data-ui="hint" className={css.hint} />;

export function Row({ center, ...rest }: ComponentPropsWithoutRef<'div'> & { center?: boolean }) {
  return <div {...rest} data-ui="row" className={cx(css.row, center && css.center)} />;
}
