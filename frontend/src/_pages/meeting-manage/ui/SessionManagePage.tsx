import type { ReactNode } from 'react';
import Link from 'next/link';
import type { Meeting } from 'contracts';
import { Button, Note, Panel, Row, Subtitle } from 'design-system';
import { findMeeting, MeetingFailed, SessionFacts, stageOf } from '@/entities/student-meeting';
import { CONTACT_EMAIL, routes } from '@/shared/config';
import { formatDay, formatTime } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { CancelSession } from './CancelSession';

/* Mentoria aberta pelo link do e-mail: ver, mudar o horário ou cancelar. */
export async function SessionManagePage({ id }: { id: string }) {
  const meeting = await findMeeting(id);
  if (!meeting)
    return (
      <StudentShell narrow help>
        <MeetingFailed href={routes.meeting(id)} />
      </StudentShell>
    );
  const { canceled } = meeting;
  return (
    <StudentShell narrow help>
      <PageTitle key={String(canceled)}>
        {canceled ? 'Encontro cancelado' : 'Seu encontro'}
      </PageTitle>
      <Panel as="div" tone={canceled ? undefined : 'night'}>
        <SessionFacts meeting={meeting} />
      </Panel>
      {nextStep(meeting)}
    </StudentShell>
  );
}

const Again = ({ children }: { children: ReactNode }) => (
  <>
    <p>{children}</p>
    <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
      Agendar outro horário
    </Button>
  </>
);

function nextStep(meeting: Meeting) {
  const { id, emailed, moved } = meeting;
  const start = Date.parse(meeting.start);
  switch (stageOf(meeting)) {
    case 'canceled':
      return (
        <Again>Nada foi cobrado.{emailed && ' Enviamos a confirmação para o seu e-mail.'}</Again>
      );
    case 'over':
      return <Again>Este encontro já aconteceu.</Again>;
    case 'late':
      return (
        <>
          <Note>
            Faltam menos de 24 horas, então não dá mais para mudar nem cancelar por aqui: não
            haveria tempo de oferecer o horário a outra pessoa. Se surgiu um imprevisto, escreva
            para mim.
          </Note>
          <Button as="a" variant="primary" href={`mailto:${CONTACT_EMAIL}`}>
            Escrever para mim
          </Button>
        </>
      );
    case 'open':
      return (
        <>
          <Subtitle>
            {moved ? (
              <>
                O horário já mudou uma vez e não dá para mudar de novo. Se não puder vir, cancele ou{' '}
                <a href={`mailto:${CONTACT_EMAIL}`}>escreva para mim</a>.
              </>
            ) : (
              'Você pode mudar o horário uma vez, até 24 horas antes.'
            )}
          </Subtitle>
          <Row>
            {!moved && (
              <Button as={Link} variant="primary" href={routes.meetingMove(id)}>
                Mudar horário
              </Button>
            )}
            <CancelSession id={id} when={`${formatDay(start)}, às ${formatTime(start)}`} />
          </Row>
        </>
      );
  }
}
