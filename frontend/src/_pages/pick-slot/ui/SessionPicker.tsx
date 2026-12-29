'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Openings } from 'contracts';
import { Button, Note, SelectionBar } from 'design-system';
import { upcomingOf, useSchedule } from '@/entities/schedule';
import { bookingActions, LeaveGuard, MyMeetings, useDraft } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDate, formatDay, formatTime } from '@/shared/lib';
import { openingSlots } from '../model/openings';
import { ClosedSchedule } from './ClosedSchedule';
import { SlotPicker } from './SlotPicker';

type Props = { openings: Openings; today: string };

export function SessionPicker({ openings, today }: Props) {
  const router = useRouter();
  const draft = useDraft();
  // Os encontros da pessoa ainda são de demonstração.
  const schedule = useSchedule();
  useEffect(() => bookingActions.start('mentoria'), []);

  const { now, lastMonth, slots: all } = openingSlots(openings, today);
  const slots = all.filter(({ start }) => start >= draft.freeFrom);
  const mine = schedule?.me ? upcomingOf(schedule, schedule.me) : [];
  const ready = draft.service === 'mentoria' && !draft.done;
  // Um horário escolhido antes pode já ter sido ocupado.
  const slot = (ready && slots.find(({ start }) => start === draft.slot?.start)) || null;

  return (
    <>
      {draft.freeFrom > 0 && (
        <Note>
          Mostrando horários a partir de {formatDate(draft.freeFrom)}, quando você poderá agendar de
          novo.
        </Note>
      )}
      {schedule && <MyMeetings schedule={schedule} />}
      {slots.length ? (
        <SlotPicker
          now={now}
          lastMonth={lastMonth}
          slots={slots}
          mine={mine}
          minutes={30}
          chosen={slot}
          onChoose={bookingActions.choose}
          legend={mine.length ? [{ mark: 'own', label: 'Seu encontro' }] : []}
        />
      ) : (
        <ClosedSchedule />
      )}
      <SelectionBar
        choice={
          slot && {
            title: `${formatDay(slot.start)}, ${formatTime(slot.start)}`,
            detail: 'Mentoria grátis',
          }
        }
        action={
          <Button variant="primary" onClick={() => router.push(routes.form)}>
            Continuar
          </Button>
        }
      />
      <LeaveGuard
        reason={slot && 'booking'}
        start={slot?.start ?? 0}
        inside={[routes.pick('mentoria'), routes.form]}
        onLeave={() => bookingActions.choose(null)}
      />
    </>
  );
}
