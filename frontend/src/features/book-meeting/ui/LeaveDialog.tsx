'use client';

import { Button, Dialog } from 'design-system';
import { formatDay, formatTime } from '@/shared/lib';

export type LeaveReason = 'booking' | 'pix' | 'swap' | 'move';

const copyFor = (reason: LeaveReason, when: string) =>
  ({
    booking: {
      title: 'Sair sem agendar?',
      text: `Você escolheu ${when}, mas o encontro ainda não está marcado. Se sair agora, esse horário não fica reservado para você.`,
      stay: 'Continuar agendando',
      leave: 'Sair sem agendar',
    },
    pix: {
      title: 'Sair do pagamento?',
      text: `Se sair agora, o horário de ${when} volta para a agenda. Se você já pagou, espere nesta tela: a confirmação aparece sozinha.`,
      stay: 'Continuar no pagamento',
      leave: 'Sair do pagamento',
    },
    swap: {
      title: 'Trocar o horário?',
      text: `Se trocar agora, o horário de ${when} volta para a agenda e este código Pix deixa de valer. Se você já pagou, espere nesta tela: a confirmação aparece sozinha.`,
      stay: 'Continuar no pagamento',
      leave: 'Trocar horário',
    },
    move: {
      title: 'Sair sem mudar o horário?',
      text: 'O novo horário ainda não foi confirmado. Se sair agora, seu encontro continua marcado como estava.',
      stay: 'Continuar a mudança',
      leave: 'Manter como estava',
    },
  })[reason];

type Props = {
  open: boolean;
  reason: LeaveReason;
  start: number;
  onStay: () => void;
  onLeave: () => void;
};

export function LeaveDialog({ open, reason, start, onStay, onLeave }: Props) {
  const when = `${formatDay(start).toLowerCase()}, às ${formatTime(start)}`;
  const copy = copyFor(reason, when);
  return (
    <Dialog
      open={open}
      onClose={onStay}
      title={copy.title}
      actions={
        <>
          <Button variant="primary" onClick={onStay}>
            {copy.stay}
          </Button>
          <Button onClick={onLeave}>{copy.leave}</Button>
        </>
      }
    >
      {copy.text}
    </Dialog>
  );
}
