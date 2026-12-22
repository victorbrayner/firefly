import type { ComponentPropsWithoutRef, ElementType, ReactNode, Ref } from 'react';
import { cx } from '../lib';
import css from './SlotButton.module.css';

export const SlotGrid = ({ children }: { children: ReactNode; ref?: Ref<HTMLDivElement> }) => (
  <div className={css.slots}>{children}</div>
);

type Own<T extends ElementType> = {
  as?: T;
  time: string;
  detail: string;
  premium?: boolean;
  // Encontro que já é da pessoa.
  own?: boolean;
};

export function SlotButton<T extends ElementType = 'button'>({
  as,
  time,
  detail,
  premium,
  own,
  ...rest
}: Own<T> & Omit<ComponentPropsWithoutRef<T>, keyof Own<T>>) {
  const Component: ElementType = as ?? 'button';
  return (
    <Component
      {...(as ? {} : { type: 'button' })}
      {...rest}
      data-ui="slot"
      data-sweep=""
      className={cx(css.slot, premium && css.premium, own && css.own)}
    >
      <strong>{time}</strong>
      <small>{detail}</small>
    </Component>
  );
}
