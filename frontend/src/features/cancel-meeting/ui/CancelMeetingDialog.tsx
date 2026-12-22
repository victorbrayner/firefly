'use client';

import { Button, Dialog, toast } from 'design-system';
import { refundsOnCancel, scheduleActions, type Meeting } from '@/entities/schedule';
import { formatDay, formatMoney, formatTime } from '@/shared/lib';

type Props = {
  // Encontro em questão; nulo mantém o diálogo fechado.
  meeting: Meeting | null;
  by: 'student' | 'mentor';
  now: number;
  onClose: () => void;
};

function consequence(meeting: Meeting, by: Props['by'], now: number) {
  if (!meeting.price) return 'O horário volta para a agenda.';
  const price = formatMoney(meeting.price);
  return refundsOnCancel(meeting, by, now)
    ? `O valor de ${price} será devolvido por inteiro via Pix.`
    : `Faltam menos de 24 horas, então o valor de ${price} não será devolvido.`;
}

export function CancelMeetingDialog({ meeting, by, now, onClose }: Props) {
  const mentor = by === 'mentor';
  const cancel = () => {
    if (!meeting) return;
    scheduleActions.cancel(meeting.id, by);
    onClose();
    toast(
      mentor
        ? `Encontro cancelado. O aviso para ${meeting.name} vai por e-mail.`
        : 'Encontro cancelado.'
    );
  };
  return (
    <Dialog
      open={meeting !== null}
      onClose={onClose}
      title={`Cancelar ${mentor && meeting ? `o encontro com ${meeting.name}` : 'este encontro'}?`}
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
        `${formatDay(meeting.start)}, às ${formatTime(meeting.start)}. ${consequence(meeting, by, now)}`}
    </Dialog>
  );
}
