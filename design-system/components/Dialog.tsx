'use client';

import { useEffect, useId, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import css from './Dialog.module.css';
import { Row } from './Text';

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  // A primeira ação recebe o foco: use nela a escolha que não perde nada.
  actions: ReactNode;
};

const never = () => () => {};

/* Desenhado direto no body, para não herdar as cores da área que o abriu. */
export function Dialog({ open, onClose, title, children, actions }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false
  );
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>('[data-ui="btn"]')?.focus();
    return () => dialog.close();
  }, [open]);
  if (!inBrowser) return null;
  return createPortal(
    <dialog
      ref={ref}
      className={css.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open && (
        <>
          <h2 id={titleId}>{title}</h2>
          <p>{children}</p>
          <Row>{actions}</Row>
        </>
      )}
    </dialog>,
    document.body
  );
}
