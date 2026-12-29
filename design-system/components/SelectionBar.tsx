import type { ReactNode } from 'react';
import css from './SelectionBar.module.css';

type Props = {
  // Nulo enquanto nada foi escolhido: a barra some, mas o componente fica na tela.
  choice: { title: string; detail: string } | null;
  action: ReactNode;
};

/* Barra fixa com a escolha feita e o próximo passo. O leitor de tela só anuncia mudanças em uma
   região que já existia, por isso ela fica fora da barra e sempre presente. */
export function SelectionBar({ choice, action }: Props) {
  return (
    <>
      <p className="sr-only" role="status">
        {choice && `${choice.title}. ${choice.detail}`}
      </p>
      {choice && (
        <div className={css.pickbar} data-ui="pickbar">
          <i className={css.pickLight} data-ui="pickLight" aria-hidden="true" />
          <div>
            <strong>{choice.title}</strong>
            <span>{choice.detail}</span>
          </div>
          {action}
        </div>
      )}
    </>
  );
}
