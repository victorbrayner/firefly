import type { ReactNode } from 'react';
import { Chevron } from './Chevron';
import css from './Disclosure.module.css';

/* Pergunta que abre a resposta. A luz ao lado acende enquanto ela está aberta. */
export const Disclosure = ({ title, children }: { title: string; children: ReactNode }) => (
  <details className={css.disclosure}>
    <summary>
      {title}
      <Chevron to="down" />
    </summary>
    <p>{children}</p>
  </details>
);
