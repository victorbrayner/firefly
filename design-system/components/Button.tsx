import type { ComponentPropsWithoutRef, ElementType } from 'react';
import { cx } from '../lib';
import css from './Button.module.css';

type Own<T extends ElementType> = {
  // Elemento a usar, por exemplo o Link do Next.
  as?: T;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'default' | 'small';
  wide?: boolean;
};
export type ButtonProps<T extends ElementType = 'button'> = Own<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof Own<T>>;

export function Button<T extends ElementType = 'button'>({
  as,
  variant = 'secondary',
  size = 'default',
  wide,
  className,
  ...rest
}: ButtonProps<T>) {
  const Component: ElementType = as ?? 'button';
  return (
    <Component
      {...(as ? {} : { type: 'button' })}
      {...rest}
      data-ui="btn"
      data-sweep=""
      className={cx(
        css.btn,
        variant !== 'secondary' && css[variant],
        size === 'small' && css.small,
        wide && css.wide,
        className
      )}
    />
  );
}

type TextButtonProps<T extends ElementType> = { as?: T } & Omit<ComponentPropsWithoutRef<T>, 'as'>;

/* Ação com aparência de link. */
export function TextButton<T extends ElementType = 'button'>({
  as,
  className,
  ...rest
}: TextButtonProps<T>) {
  const Component: ElementType = as ?? 'button';
  return (
    <Component
      {...(as ? {} : { type: 'button' })}
      {...rest}
      data-ui="link"
      className={cx(css.link, className)}
    />
  );
}

export function IconButton(props: ComponentPropsWithoutRef<'button'> & { 'aria-label': string }) {
  return <button type="button" {...props} className={css.icon} />;
}
