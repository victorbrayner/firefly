'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Agenda, AgendaMeeting } from 'contracts';
import { ArtPanel, Button, Note, Subtitle } from 'design-system';
import { routes } from '@/shared/config';
import { formatDay } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';
import { groupByDay } from '../model/agenda';
import { CancelMeeting } from './CancelMeeting';
import { LaterMeeting, NextMeeting } from './MeetingCard';
import css from './mentor-agenda.module.css';

export function MentorAgenda({ meetings, google, now }: Agenda & { now: number }) {
  useFreshAgenda();
  const [canceling, setCanceling] = useState<AgendaMeeting | null>(null);
  const [next, ...later] = meetings;
  return (
    <>
      <PageTitle>Agenda</PageTitle>
      <Subtitle>
        {meetings.length || 'Nenhum'}{' '}
        {meetings.length < 2 ? 'encontro marcado' : 'encontros marcados'}.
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
