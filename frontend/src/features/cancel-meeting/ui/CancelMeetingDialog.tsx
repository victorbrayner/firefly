'use client';

import { Button, Dialog, toast } from 'design-system';
import { refundsOnCancel, scheduleActions, type Meeting } from '@/entities/schedule';
import { formatDay, formatMoney, formatTime } from '@/shared/lib';

type Props = {
  // Encontro em questão; nulo mantém o diálogo fechado.
  meeting: Meeting | null;
  now: number;
  onClose: () => void;
};

function consequence(meeting: Meeting, now: number) {
  if (!meeting.price) return 'O horário volta para a agenda.';
  const price = formatMoney(meeting.price);
  return refundsOnCancel(meeting, 'student', now)
    ? `O valor de ${price} será devolvido por inteiro via Pix.`
    : `Faltam menos de 24 horas, então o valor de ${price} não será devolvido.`;
}

export function CancelMeetingDialog({ meeting, now, onClose }: Props) {
  const cancel = () => {
    if (!meeting) return;
    scheduleActions.cancel(meeting.id, 'student');
    onClose();
    toast('Encontro cancelado.');
  };
  return (
    <Dialog
      open={meeting !== null}
      onClose={onClose}
      title="Cancelar este encontro?"
      actions={
        <>
          <Button onClick={onClose}>Manter encontro</Button>
          <Button variant="danger" onClick={cancel}>
            Cancelar encontro
          </Button>
        </>
      }
    >
      {meeting &&
        `${formatDay(meeting.start)}, às ${formatTime(meeting.start)}. ${consequence(meeting, now)}`}
    </Dialog>
  );
}
