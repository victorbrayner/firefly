'use client';

import Link from 'next/link';
import { Button, TextButton } from 'design-system';
import { KIND_NAMES, scheduleActions, upcomingOf, type ScheduleState } from '@/entities/schedule';
import { routes } from '@/shared/config';
import { formatDay, formatTime } from '@/shared/lib';
import { bookingActions } from '../model/draft';
import css from './my-meetings.module.css';

/* Encontros já marcados da pessoa reconhecida neste aparelho. */
export function MyMeetings({ schedule }: { schedule: ScheduleState }) {
  const mine = schedule.me ? upcomingOf(schedule, schedule.me) : [];
  if (!mine.length) return null;
  const forget = () => {
    bookingActions.choose(null);
    scheduleActions.recognize(null);
  };
  return (
    <section className={css.mine} aria-label="Seus encontros marcados">
      {mine.map(({ id, start, kind }, i) => (
        <div key={id}>
          <p>
            <small>Você já tem um encontro marcado</small>
            <strong>
              {formatDay(start)}, às {formatTime(start)}
            </strong>
            <span>{KIND_NAMES[kind]}</span>
          </p>
          <div className={css.actions}>
            <Button as={Link} size="small" href={routes.meeting(id)}>
              Mudar ou cancelar
            </Button>
            {i === mine.length - 1 && <TextButton onClick={forget}>Não é você?</TextButton>}
          </div>
        </div>
      ))}
    </section>
  );
}
