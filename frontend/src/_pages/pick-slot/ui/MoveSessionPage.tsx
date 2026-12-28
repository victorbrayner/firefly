import { redirect } from 'next/navigation';
import { Subtitle } from 'design-system';
import { findMeeting, MeetingFailed, stageOf } from '@/entities/student-meeting';
import { findOpenings } from '@/entities/opening';
import { routes } from '@/shared/config';
import { calendar, formatDay, formatTime } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { ClosedSchedule, OpeningsFailed } from './ClosedSchedule';
import { MoveSession } from './MoveSession';

export async function MoveSessionPage({ id }: { id: string }) {
  const [meeting, openings] = await Promise.all([findMeeting(id), findOpenings()]);
  if (!meeting)
    return (
      <StudentShell narrow help>
        <MeetingFailed href={routes.meetingMove(id)} />
      </StudentShell>
    );
  // Fora do prazo, cancelado ou já mudado: a página do encontro explica.
  if (stageOf(meeting) !== 'open' || meeting.moved) redirect(routes.meeting(id));
  const start = Date.parse(meeting.start);
  return (
    <StudentShell back={routes.meeting(id)} help>
      <PageTitle>Escolha o novo horário</PageTitle>
      <Subtitle>
        Hoje está marcado para {formatDay(start).toLowerCase()}, às {formatTime(start)}, e continua
        assim até você confirmar o novo. Escolha com calma: só dá para mudar uma vez. Horário de
        Brasília.
      </Subtitle>
      {!openings ? (
        <OpeningsFailed href={routes.meetingMove(id)} />
      ) : openings.starts.length ? (
        <MoveSession id={id} openings={openings} today={calendar.today()} />
      ) : (
        <ClosedSchedule />
      )}
    </StudentShell>
  );
}
