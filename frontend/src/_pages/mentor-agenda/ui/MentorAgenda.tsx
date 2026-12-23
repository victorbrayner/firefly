'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { AgendaMeeting } from 'contracts';
import { ArtPanel, Button, Note, Subtitle } from 'design-system';
import { routes } from '@/shared/config';
import { formatDay, plural } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';
import type { AgendaView } from '../api/load-agenda';
import { groupByDay } from '../model/agenda';
import { Attendance } from './Attendance';
import { CancelMeeting } from './CancelMeeting';
import { LaterMeeting, NextMeeting } from './MeetingCard';
import { PausedStudents } from './PausedStudents';
import css from './mentor-agenda.module.css';

export function MentorAgenda({ agenda: { meetings, google }, attendance, now }: AgendaView) {
  useFreshAgenda();
  const [canceling, setCanceling] = useState<AgendaMeeting | null>(null);
  const [next, ...later] = meetings;
  const toMark = attendance.meetings.filter((meeting) => !meeting.attendance).length;
  return (
    <>
      <PageTitle>Agenda</PageTitle>
      <Subtitle>
        {meetings.length || 'Nenhum'}{' '}
        {meetings.length < 2 ? 'encontro marcado' : 'encontros marcados'}
        {toMark ? ` e ${plural(toMark, 'presença', 'presenças')} para marcar` : ''}.
      </Subtitle>
      <CancelMeeting meeting={canceling} onClose={() => setCanceling(null)} />
      {google !== 'ok' && (
        <Note>
          {google === 'disconnected'
            ? 'O Firefly perdeu o acesso à sua Google Agenda. Clique em Sair e entre de novo para religar.'
            : 'A Google Agenda não respondeu agora, então não deu para conferir se os eventos estão certos por lá.'}
        </Note>
      )}
      {next ? (
        <NextMeeting meeting={next} now={now} onCancel={setCanceling} />
      ) : (
        <section className={css.block}>
          <h2>Próximos encontros</h2>
          <ArtPanel art="moon">
            <h3>Sua agenda está livre</h3>
            <p>
              Quando alguém agendar, o encontro aparece aqui. Enquanto isso, confira se os seus
              horários estão abertos.
            </p>
            <Button as={Link} href={routes.mentorHours}>
              Ver horários
            </Button>
          </ArtPanel>
        </section>
      )}
      <Attendance meetings={attendance.meetings} />
      {later.length > 0 && (
        <section className={css.block}>
          <h2>Encontros seguintes</h2>
          {groupByDay(later).map(({ day, meetings: ofDay }) => (
            <div key={day}>
              <h3 className={css.dayhead}>{formatDay(day)}</h3>
              <ul>
                {ofDay.map((meeting) => (
                  <LaterMeeting key={meeting.id} meeting={meeting} onCancel={setCanceling} />
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      <PausedStudents students={attendance.paused} />
    </>
  );
}

/* A aba costuma ficar aberta o dia todo: ao voltar para ela, busca o que mudou. */
function useFreshAgenda() {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') router.refresh();
    };
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [router]);
}
