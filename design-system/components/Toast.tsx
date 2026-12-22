'use client';

import { useSyncExternalStore } from 'react';
import { cx } from '../lib';
import css from './Toast.module.css';

type State = { text: string; on: boolean };
const hidden: State = { text: '', on: false };
let state = hidden;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((listener) => listener());
};

/* Aviso rápido no pé da tela. */
export function toast(text: string) {
  clearTimeout(timer);
  set({ text, on: true });
  timer = setTimeout(() => set({ text, on: false }), 4500);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/* Colocado uma vez, no layout raiz. */
export function Toaster() {
  const { text, on } = useSyncExternalStore(
    subscribe,
    () => state,
    () => hidden
  );
  return (
    <div role="status" aria-live="polite" className={cx(css.toast, on && css.on)}>
      {text}
    </div>
  );
}
