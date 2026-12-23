import { Suspense } from 'react';
import { Muted, Subtitle } from 'design-system';
import { BookingSteps } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { calendar } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { findOpenings } from '../api/find-openings';
import { ClosedSchedule, OpeningsFailed } from './ClosedSchedule';
import { SessionPicker } from './SessionPicker';

/* O título aparece na hora; os horários chegam quando a API responde. */
export function PickSessionPage() {
  return (
    <StudentShell>
      <BookingSteps current="Horário" paid={false} />
      <PageTitle>Quando vamos conversar?</PageTitle>
      <Subtitle>
        Mentoria de carreira grátis, 30 minutos, pelo Google Meet. Horário de Brasília.
      </Subtitle>
      <Suspense fallback={<Muted role="status">Buscando os horários livres…</Muted>}>
        <Openings />
      </Suspense>
    </StudentShell>
  );
}

async function Openings() {
  const openings = await findOpenings();
  if (!openings) return <OpeningsFailed href={routes.pick('mentoria')} />;
  if (!openings.starts.length) return <ClosedSchedule />;
  return <SessionPicker openings={openings} today={calendar.today()} />;
}
