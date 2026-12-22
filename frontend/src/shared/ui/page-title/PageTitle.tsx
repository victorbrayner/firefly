'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/* Título da tela. Recebe o foco ao aparecer, para o leitor de tela anunciar a mudança. */
export function PageTitle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={ref} tabIndex={-1}>
      {children}
    </h1>
  );
}
