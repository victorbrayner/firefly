import type { ReactNode } from 'react';
import css from './summary-layout.module.css';

/* A tarefa à esquerda e o resumo do encontro à direita; no celular, o resumo vem antes. */
export const SummaryLayout = ({ children }: { children: ReactNode }) => (
  <div className={css.two}>{children}</div>
);
