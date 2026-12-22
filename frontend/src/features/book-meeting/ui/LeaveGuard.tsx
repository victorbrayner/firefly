'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { guardBack } from '@/shared/lib';
import { LeaveDialog, type LeaveReason } from './LeaveDialog';

type Props = {
  // Nulo quando não há o que perder.
  reason: LeaveReason | null;
  start: number;
  // Etapas do próprio fluxo, onde a escolha continua valendo.
  inside: readonly string[];
  // Chamado quando a pessoa confirma a saída.
  onLeave: (path: string) => void;
};

/* Posição desta tela no histórico; sem a API, supõe que a pessoa voltou uma tela. */
const historyIndex = () =>
  (window as { navigation?: { currentEntry?: { index: number } } }).navigation?.currentEntry?.index;

/* Segura quem sai no meio do fluxo por um link, pelo voltar do navegador ou fechando a aba. */
export function LeaveGuard({ reason, start, inside, onLeave }: Props) {
  const router = useRouter();
  const [pending, setPending] = useState<{ path: string; go: () => void } | null>(null);
  const latest = useRef({ inside });
  useEffect(() => {
    latest.current = { inside };
  });

  const active = reason !== null;
  useEffect(() => {
    if (!active) return;
    const here = historyIndex();
    let undoing = false;
    let allowed = false;
    const safe = (path: string) => latest.current.inside.includes(path);

    const onClick = (event: MouseEvent) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.button) return;
      const link = event.target instanceof Element && event.target.closest('a');
      if (!link || link.target || link.origin !== location.origin || safe(link.pathname)) return;
      event.preventDefault();
      event.stopPropagation();
      const path = link.pathname;
      setPending({ path, go: () => router.push(path) });
    };
    /* O navegador só avisa depois que já saiu: desfaz o passo, pergunta e, se for o caso, refaz.
       guardBack é chamado antes do roteador do Next, que assim não troca a tela. */
    const onPop = (event: PopStateEvent) => {
      if (undoing) {
        undoing = false;
        event.stopImmediatePropagation();
        return;
      }
      const path = location.pathname;
      if (allowed || safe(path)) return;
      event.stopImmediatePropagation();
      const now = historyIndex();
      const step = now === undefined || here === undefined || now === here ? -1 : now - here;
      setPending({
        path,
        go: () => {
          allowed = true;
          history.go(step);
        },
      });
      undoing = true;
      history.go(-step);
    };
    // Recarregar ou fechar a aba: aqui o texto da pergunta é do navegador.
    const onUnload = (event: BeforeUnloadEvent) => event.preventDefault();

    document.addEventListener('click', onClick, true);
    const release = guardBack(onPop);
    window.addEventListener('beforeunload', onUnload);
    return () => {
      document.removeEventListener('click', onClick, true);
      release();
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [active, router]);

  if (!reason) return null;
  return (
    <LeaveDialog
      open={pending !== null}
      reason={reason}
      start={start}
      onStay={() => setPending(null)}
      onLeave={() => {
        if (!pending) return;
        setPending(null);
        pending.go();
        onLeave(pending.path);
      }}
    />
  );
}
