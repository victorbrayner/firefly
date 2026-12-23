'use client';

import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import type { AgendaMeeting } from 'contracts';
import { Button, Dialog, Note, toast } from 'design-system';
import { formatDay, formatTime } from '@/shared/lib';
import { cancelMeetingAction } from '../api/cancel-meeting-action';

type Props = {
  // Encontro em questão; nulo mantém o diálogo fechado.
  meeting: AgendaMeeting | null;
  onClose: () => void;
};

/* Pede confirmação e conta o que ficou por resolver, já que o encontro some da lista. */
export function CancelMeeting({ meeting, onClose }: Props) {
  const [problem, setProblem] = useState<ReactNode>(null);
  const [sending, startSending] = useTransition();
  // O aviso fica no alto, e o encontro cancelado pode estar no fim da lista.
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (problem) notice.current?.scrollIntoView({ block: 'center' });
  }, [problem]);

  const cancel = () => {
    if (!meeting || sending) return;
    const { id, name, email } = meeting;
    setProblem(null);
    startSending(async () => {
      // Sem internet, nem chega ao servidor.
      const result = await cancelMeetingAction(id).catch(() => null);
      onClose();
      if (!result)
        return setProblem(
          <>
            <strong>O encontro com {name} não foi cancelado.</strong> Espere alguns segundos e tente
            de novo.
          </>
        );
      if (result.emailed && result.eventRemoved)
        return toast(`Encontro cancelado. ${name} recebeu um e-mail avisando.`);
      setProblem(
        <>
          <strong>O encontro com {name} foi cancelado.</strong>
          {!result.emailed && (
            <>
              {' '}
              Mas o e-mail não saiu: <a href={`mailto:${email}`}>escreva para {email}</a> avisando.
            </>
          )}
          {!result.eventRemoved &&
            ' O evento ainda está na sua Google Agenda. O Firefly tenta apagar de novo a cada 30 minutos.'}
        </>
      );
    });
  };
  return (
    <>
      <div ref={notice} role="alert">
        {problem && <Note>{problem}</Note>}
      </div>
      <Dialog
        open={meeting !== null}
        onClose={onClose}
        title={meeting ? `Cancelar o encontro com ${meeting.name}?` : ''}
        actions={
          <>
            <Button onClick={onClose}>Manter encontro</Button>
            <Button variant="danger" aria-disabled={sending} onClick={cancel}>
              {sending ? 'Cancelando…' : 'Cancelar encontro'}
            </Button>
          </>
        }
      >
        {meeting && (
          <>
            {formatDay(Date.parse(meeting.start))}, às {formatTime(Date.parse(meeting.start))}. O
            aluno recebe um e-mail avisando, e o horário volta para a agenda. Se você não puder
            atender nesse dia, bloqueie-o em Horários.
          </>
        )}
      </Dialog>
    </>
  );
}
