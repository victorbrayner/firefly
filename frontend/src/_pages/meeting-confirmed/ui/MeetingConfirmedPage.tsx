'use client';

import Link from 'next/link';
import { Button, CheckMark, Hint, Row, Subtitle } from 'design-system';
import { MeetingFacts, useMeeting } from '@/entities/schedule';
import { BookingSteps } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { GardenHero, PageTitle, StudentShell } from '@/shared/ui';

export function MeetingConfirmedPage({ id }: { id: number }) {
  const found = useMeeting(id);
  if (!found) return <StudentShell narrow>{null}</StudentShell>;
  const { meeting } = found;
  return (
    <StudentShell narrow garden="joined" help>
      {!meeting.moved && <BookingSteps current="Pronto" paid={meeting.price > 0} />}
      <GardenHero
        arrival
        text={
          <>
            <CheckMark arrival={String(id)} />
            <PageTitle>{meeting.moved ? 'Horário alterado' : 'Está marcado'}</PageTitle>
            <Subtitle>
              Enviamos os detalhes para <strong>{meeting.email}</strong>.
            </Subtitle>
            <Hint>Não encontrou o e‑mail? Confira também a caixa de spam.</Hint>
          </>
        }
        panel={
          <>
            <MeetingFacts meeting={meeting} />
            <Row>
              <Button as={Link} href={routes.meeting(id)}>
                Mudar ou cancelar
              </Button>
              <Button as={Link} href={routes.meetingEmail(id)}>
                Ver o e-mail enviado
              </Button>
            </Row>
          </>
        }
      />
    </StudentShell>
  );
}
