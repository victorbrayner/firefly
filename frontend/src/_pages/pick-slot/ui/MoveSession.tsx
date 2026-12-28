'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { MAX_MOVES, type Openings } from 'contracts';
import { Button, Note, SelectionBar } from 'design-system';
import { LeaveGuard, type Choice } from '@/features/book-meeting';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { calendar, formatDate, formatDay, formatTime } from '@/shared/lib';
import { moveSessionAction, type MoveProblem } from '../api/move-session-action';
import { openingSlots } from '../model/openings';
import { SlotPicker } from './SlotPicker';

type Props = { id: string; openings: Openings; today: string };

export function MoveSession({ id, openings, today }: Props) {
  const router = useRouter();
  const [wanted, setWanted] = useState<Choice | null>(null);
  const [problem, setProblem] = useState<MoveProblem | null>(null);
  const [moved, setMoved] = useState(false);
  const [sending, startSending] = useTransition();
  const { now, lastMonth, slots } = openingSlots(openings, today);
  // O horário escolhido pode ter saído da lista, que é buscada de novo depois de uma recusa.
  const slot = slots.find(({ start }) => start === wanted?.start) ?? null;

  const choose = (choice: Choice) => {
    setProblem(null);
    setWanted(choice);
  };
  const move = () => {
    if (!slot || sending || moved) return;
    setProblem(null);
    startSending(async () => {
      // Sem internet, nem chega ao servidor.
      const start = new Date(slot.start).toISOString();
      const found = await moveSessionAction(id, start).catch(() => ({ reason: 'failed' as const }));
      switch (found?.reason) {
        case undefined:
          setMoved(true);
          return router.replace(routes.meetingDone(id));
        case 'tooLate':
        case 'canceled':
          // A página do encontro mostra a situação dele.
          setMoved(true);
          return router.replace(routes.meeting(id));
        default:
          setProblem(found);
      }
    });
  };
  return (
    <>
      <div role="alert">{problem && <Note>{explain(problem)}</Note>}</div>
      <SlotPicker
        now={now}
        lastMonth={lastMonth}
        slots={slots}
        mine={[]}
        minutes={30}
        chosen={slot}
        onChoose={choose}
        legend={[]}
      />
      {slot && (
        <SelectionBar
          title={`${formatDay(slot.start)}, ${formatTime(slot.start)}`}
          detail="Sem custo para mudar"
          action={
            <Button variant="primary" aria-disabled={sending} onClick={move}>
              {sending ? 'Mudando…' : 'Confirmar novo horário'}
            </Button>
          }
        />
      )}
      <LeaveGuard
        reason={slot && !moved ? 'move' : null}
        start={slot?.start ?? 0}
        inside={[]}
        onLeave={() => setWanted(null)}
      />
    </>
  );
}

function explain(problem: MoveProblem) {
  switch (problem.reason) {
    case 'taken':
      return (
        <>
          <strong>Esse horário acabou de ser ocupado.</strong> O seu encontro continua como estava.
          Escolha outro.
        </>
      );
    case 'tooSoon':
      return (
        <>
          <strong>Esse dia é cedo demais.</strong> Entre uma mentoria grátis e outra são 15 dias.
          Escolha a partir de {formatDate(calendar.fromDateInput(problem.from))}.
        </>
      );
    case 'tooManyMoves':
      return (
        <>
          <strong>Este encontro já mudou de horário {MAX_MOVES} vezes.</strong> Ele continua como
          estava. Se precisar mudar de novo,{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>escreva para mim</a>.
        </>
      );
    case 'tooManyAttempts':
      return (
        <>
          <strong>Foram muitas tentativas pela sua conexão.</strong> O seu encontro continua como
          estava. Tente de novo em uma hora ou, se preferir,{' '}
          <a href={`mailto:${CONTACT_EMAIL}`}>escreva para mim</a>.
        </>
      );
    default:
      return (
        <>
          <strong>Não foi possível mudar agora.</strong> O seu encontro continua como estava. Espere
          alguns segundos e tente de novo.
        </>
      );
  }
}
