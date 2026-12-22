import type { ComponentPropsWithoutRef, ElementType } from 'react';
import css from './Columns.module.css';

/* Dois painéis lado a lado; um embaixo do outro no celular. */
export function Columns<T extends ElementType = 'div'>({
  as,
  ...rest
}: { as?: T } & Omit<ComponentPropsWithoutRef<T>, 'as' | 'className'>) {
  const Component: ElementType = as ?? 'div';
  return <Component {...rest} className={css.columns} />;
}
