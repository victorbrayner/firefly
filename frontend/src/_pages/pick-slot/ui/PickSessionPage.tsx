import { Suspense } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { OpeningsSchema } from 'contracts';
import { Muted, Subtitle } from 'design-system';
import { BookingSteps } from '@/features/book-meeting';
import { request } from '@/shared/api';
import { calendar } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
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
  const openings = await request('/openings', OpeningsSchema).catch((error: unknown) => {
    unstable_rethrow(error);
    console.error('Os horários livres não carregaram.', error);
    return null;
  });
  if (!openings) return <OpeningsFailed />;
  if (!openings.starts.length) return <ClosedSchedule />;
  return <SessionPicker openings={openings} today={calendar.today()} />;
}
