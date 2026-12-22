'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Note, Panel, Row } from 'design-system';
import { MeetingFacts, RULES, useMeeting, type Meeting } from '@/entities/schedule';
import { CancelMeetingDialog } from '@/features/cancel-meeting';
import { routes } from '@/shared/config';
import { formatMoney } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';

const refundText = ({ refunded, price }: Meeting) =>
  refunded
    ? `Os ${formatMoney(price)} voltam por Pix para a conta que fez o pagamento.`
    : price
      ? 'O cancelamento foi feito com menos de 24 horas, por isso não há reembolso.'
      : 'Nada foi cobrado.';

export function MeetingManagePage({ id }: { id: number }) {
  const found = useMeeting(id);
  const [canceling, setCanceling] = useState(false);
  if (!found) return <StudentShell narrow>{null}</StudentShell>;
  const {
    meeting,
    schedule: { now },
  } = found;
  const canceled = meeting.status === 'canceled' || meeting.status === 'canceledByMentor';
  const over = meeting.status !== 'confirmed' || meeting.start < now;
  const late = meeting.start - now < RULES.changeLimit;

  return (
    <StudentShell narrow help>
      <PageTitle key={String(canceled)}>
        {canceled ? 'Encontro cancelado' : 'Seu encontro'}
      </PageTitle>
      <Panel as="div" tone={canceled ? undefined : 'night'}>
        <MeetingFacts meeting={meeting} struck={canceled} />
      </Panel>
      {over ? (
        <>
          <p>{canceled ? refundText(meeting) : 'Este encontro já aconteceu.'}</p>
          <Button as={Link} variant="primary" href={routes.pick(meeting.service)}>
            Agendar outro horário
          </Button>
        </>
      ) : (
        <>
          {late && (
            <Note>
              Faltam menos de 24 horas, então não dá mais para mudar o horário.
              {meeting.price ? ' Se cancelar agora, o valor não será devolvido.' : ''}
            </Note>
          )}
          <Row>
            {!late && (
              <Button as={Link} variant="primary" href={routes.meetingMove(id)}>
                Mudar horário
              </Button>
            )}
            <Button variant="danger" onClick={() => setCanceling(true)}>
              Cancelar encontro
            </Button>
          </Row>
        </>
      )}
      <CancelMeetingDialog
        meeting={canceling ? meeting : null}
        by="student"
        now={now}
        onClose={() => setCanceling(false)}
      />
    </StudentShell>
  );
}
