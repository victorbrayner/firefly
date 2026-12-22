'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArtPanel, Button, Facts, Panel, Row, Subtitle, TextButton, toast } from 'design-system';
import {
  answerFacts,
  isPaused,
  KindTag,
  scheduleActions,
  useSchedule,
  type Meeting,
} from '@/entities/schedule';
import { CancelMeetingDialog } from '@/features/cancel-meeting';
import { routes } from '@/shared/config';
import { calendar, formatDay, formatShortDate, formatTime } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';
import css from './mentor-agenda.module.css';

const { DAY, MINUTE, startOfDay } = calendar;
const endOf = ({ start, minutes }: Meeting) => start + minutes * MINUTE;
const allFacts = ({ email, answers }: Meeting) => [
  { label: 'E-mail', value: email },
  ...answerFacts(answers),
];

export function MentorAgendaPage() {
  const schedule = useSchedule();
  const [canceling, setCanceling] = useState<Meeting | null>(null);
  if (!schedule) return <PageTitle>Agenda</PageTitle>;

  const { now, marked } = schedule;
  const sorted = [...schedule.meetings].sort((a, b) => a.start - b.start);
  const pending = sorted.filter(
    ({ id, status, start }) => (status === 'confirmed' && start < now) || marked.includes(id)
  );
  const upcoming = sorted.filter(({ status, start }) => status === 'confirmed' && start >= now);
  const [next, ...later] = upcoming;
  const days = [...new Set(later.map(({ start }) => startOfDay(start)))];
  const left = pending.filter(({ status }) => status === 'confirmed').length;

  return (
    <>
      <PageTitle>Agenda</PageTitle>
      <Subtitle>
        {upcoming.length || 'Nenhum'}{' '}
        {upcoming.length < 2 ? 'encontro marcado' : 'encontros marcados'}
        {left ? ` e ${left} aguardando presença` : ''}.
      </Subtitle>
      {next && <NextMeeting meeting={next} now={now} onCancel={setCanceling} />}
      {pending.length > 0 && (
        <section className={css.block}>
          <h2>Quem compareceu?</h2>
          <ul>
            {pending.map((meeting) => (
              <Attendance key={meeting.id} meeting={meeting} />
            ))}
          </ul>
        </section>
      )}
      {!next && (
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
          {days.map((day) => (
            <div key={day}>
              <h3 className={css.dayhead}>{formatDay(day)}</h3>
              <ul>
                {later
                  .filter(({ start }) => startOfDay(start) === day)
                  .map((meeting) => (
                    <LaterMeeting key={meeting.id} meeting={meeting} onCancel={setCanceling} />
                  ))}
              </ul>
            </div>
          ))}
        </section>
      )}
      <CancelMeetingDialog
        meeting={canceling}
        by="mentor"
        now={now}
        onClose={() => setCanceling(null)}
      />
    </>
  );
}

type Cancelable = { meeting: Meeting; onCancel: (meeting: Meeting) => void };

const CancelButton = ({ meeting, onCancel }: Cancelable) => (
  <Button size="small" variant="danger" onClick={() => onCancel(meeting)}>
    Cancelar
  </Button>
);

function daysAway(time: number, now: number) {
  const days = Math.round((startOfDay(time) - startOfDay(now)) / DAY);
  return days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : `Daqui a ${days} dias`;
}

/* O próximo encontro já vem com as respostas abertas: é o que o mentor lê para se preparar. */
function NextMeeting({ meeting, now, onCancel }: Cancelable & { now: number }) {
  const { start, name } = meeting;
  return (
    <Panel tone="spotlight" className={css.upnext} aria-labelledby="h-next">
      <div className={css.upnextMain}>
        <h2 id="h-next">Próximo encontro</h2>
        <p className={css.upnextWhen}>
          <strong>
            {daysAway(start, now)}, às {formatTime(start)}
          </strong>
          <span>
            {formatDay(start)}, até {formatTime(endOf(meeting))}
          </span>
        </p>
        <div className={css.upnextWho}>
          <strong>{name}</strong>
          <KindTag meeting={meeting} />
        </div>
        <CancelButton meeting={meeting} onCancel={onCancel} />
      </div>
      <dl className={css.upnextFacts}>
        {allFacts(meeting).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

function Attendance({ meeting }: { meeting: Meeting }) {
  const { id, start, name, email, status } = meeting;
  const mark = (result: 'attended' | 'noshow') => {
    const before = isPaused(scheduleActions.read(), email);
    scheduleActions.markAttendance(id, result);
    if (!before && isPaused(scheduleActions.read(), email))
      toast(`${name} agora só agenda horário pago.`);
  };
  return (
    <li className={css.item}>
      <div className={css.time}>
        <strong>{formatTime(start)}</strong>
        <small>{formatShortDate(start)}</small>
      </div>
      <div className={css.who}>
        <strong>{name}</strong>
        <KindTag meeting={meeting} />
      </div>
      <Row>
        {status === 'confirmed' ? (
          <>
            <Button size="small" onClick={() => mark('attended')}>
              Compareceu
            </Button>
            <Button size="small" onClick={() => mark('noshow')}>
              Faltou
            </Button>
          </>
        ) : (
          <>
            <span className={`${css.state} ${css[status] ?? ''}`}>
              {status === 'attended' ? 'Compareceu' : 'Faltou'}
            </span>
            <TextButton onClick={() => scheduleActions.undoAttendance(id)}>Desfazer</TextButton>
          </>
        )}
      </Row>
    </li>
  );
}

function LaterMeeting({ meeting, onCancel }: Cancelable) {
  return (
    <li className={css.item}>
      <div className={css.time}>
        <strong>{formatTime(meeting.start)}</strong>
        <small>até {formatTime(endOf(meeting))}</small>
      </div>
      <div className={css.who}>
        <strong>{meeting.name}</strong>
        <KindTag meeting={meeting} />
        <details>
          <summary>Ver respostas</summary>
          <Facts items={allFacts(meeting)} />
        </details>
      </div>
      <Row>
        <CancelButton meeting={meeting} onCancel={onCancel} />
      </Row>
    </li>
  );
}
