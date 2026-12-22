import type { ReactNode } from 'react';
import css from './SelectionBar.module.css';

/* Barra fixa com a escolha feita e o próximo passo. */
export function SelectionBar({
  title,
  detail,
  action,
}: {
  title: string;
  detail: string;
  action: ReactNode;
}) {
  return (
    <div className={css.pickbar} data-ui="pickbar">
      <i className={css.pickLight} data-ui="pickLight" aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
      {action}
    </div>
  );
}
