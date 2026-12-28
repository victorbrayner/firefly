import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Button, CheckMark, Hint, Row, Subtitle } from 'design-system';
import { findMeeting, MeetingFailed, SessionFacts } from '@/entities/student-meeting';
import { BookingSteps } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { GardenHero, PageTitle, StudentShell } from '@/shared/ui';

/* Mentoria marcada. O endereço é secreto: só quem agendou o conhece. */
export async function SessionConfirmedPage({ id }: { id: string }) {
  const meeting = await findMeeting(id);
  if (!meeting)
    return (
      <StudentShell narrow help>
        <MeetingFailed href={routes.meetingDone(id)} />
      </StudentShell>
    );
  if (meeting.canceled) redirect(routes.meeting(id));
  const { moved } = meeting;
  return (
    <StudentShell narrow garden="joined" help>
      {!moved && <BookingSteps current="Pronto" paid={false} />}
      <GardenHero
        arrival
        text={
          <>
            <CheckMark arrival={`${id} ${meeting.start}`} />
            <PageTitle>{moved ? 'Horário alterado' : 'Está marcado'}</PageTitle>
            {meeting.emailed ? (
              <>
                <Subtitle>Enviamos os detalhes para o seu e-mail.</Subtitle>
                <Hint>Não encontrou? Confira também a caixa de spam.</Hint>
              </>
            ) : (
              <Subtitle>
                Não conseguimos enviar o e-mail. Guarde o endereço desta página: é por ela que você
                entra na sala.
              </Subtitle>
            )}
          </>
        }
        panel={
          <>
            <SessionFacts meeting={meeting} />
            <Row>
              <Button as={Link} href={routes.meeting(id)}>
                {moved ? 'Ver ou cancelar' : 'Mudar ou cancelar'}
              </Button>
            </Row>
          </>
        }
      />
    </StudentShell>
  );
}
