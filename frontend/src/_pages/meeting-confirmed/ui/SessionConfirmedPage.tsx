import { redirect, unstable_rethrow } from 'next/navigation';
import { MeetingSchema, type Meeting } from 'contracts';
import { ArtPanel, Button, CheckMark, Subtitle } from 'design-system';
import { MeetingFacts } from '@/entities/schedule';
import { BookingSteps } from '@/features/book-meeting';
import { ApiError, request } from '@/shared/api';
import { routes } from '@/shared/config';
import { calendar } from '@/shared/lib';
import { GardenHero, PageTitle, StudentShell } from '@/shared/ui';

/* Mentoria marcada. O endereço é secreto: só quem agendou o conhece. */
export async function SessionConfirmedPage({ id }: { id: string }) {
  const meeting = await findMeeting(id);
  if (!meeting) return <LoadFailed id={id} />;
  const start = Date.parse(meeting.start);
  const minutes = (Date.parse(meeting.end) - start) / calendar.MINUTE;
  return (
    <StudentShell narrow garden="joined" help>
      <BookingSteps current="Pronto" paid={false} />
      <GardenHero
        arrival
        text={
          <>
            <CheckMark arrival={id} />
            <PageTitle>Está marcado</PageTitle>
            <Subtitle>Guarde o endereço desta página: é por ela que você entra na sala.</Subtitle>
          </>
        }
        panel={
          <MeetingFacts
            meeting={{ kind: 'free', price: 0, start, minutes }}
            where={<Room link={meeting.meetLink} />}
          />
        }
      />
    </StudentShell>
  );
}

const Room = ({ link }: { link: string | null }) =>
  link ? (
    <a href={link} target="_blank" rel="noopener noreferrer">
      Entrar na sala do Google Meet
    </a>
  ) : (
    'Google Meet. O link ainda não ficou pronto e vai aparecer aqui.'
  );

/* Nulo quando a API não responde. Um encontro que não existe leva ao início. */
async function findMeeting(id: string): Promise<Meeting | null> {
  try {
    return await request(`/meetings/${encodeURIComponent(id)}`, MeetingSchema);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status < 500) redirect(routes.home);
    console.error('O encontro não carregou.', error);
    return null;
  }
}

const LoadFailed = ({ id }: { id: string }) => (
  <StudentShell narrow help>
    <ArtPanel art="tangle">
      <PageTitle>Não foi possível carregar o encontro</PageTitle>
      <p>Ele continua marcado. Espere alguns segundos e tente de novo.</p>
      {/* Recarrega a página inteira, para buscar de novo. */}
      <Button as="a" variant="primary" href={routes.meetingDone(id)}>
        Tentar de novo
      </Button>
    </ArtPanel>
  </StudentShell>
);
