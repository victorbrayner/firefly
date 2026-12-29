'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button, FieldGroup, Segmented, SelectionBar, Subtitle } from 'design-system';
import { findSlots, priceOf, upcomingOf, useSchedule } from '@/entities/schedule';
import {
  bookingActions,
  BookingSteps,
  LeaveGuard,
  minutesOf,
  MyMeetings,
  useDraft,
} from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDay, formatDuration, formatMoney, formatTime } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { lastMonth } from '../model/month-view';
import { NoSlots } from './NoSlots';
import { SlotPicker } from './SlotPicker';

/* Aula particular: dados de demonstração até o Pix existir. */
export function PickLessonPage() {
  const router = useRouter();
  const schedule = useSchedule();
  const draft = useDraft();
  useEffect(() => bookingActions.start('aula'), []);
  const ready = draft.service === 'aula' && !draft.done;
  const slot = ready ? draft.slot : null;

  const header = (
    <>
      <BookingSteps current="Horário" paid />
      <PageTitle>Quando vai ser a sua aula?</PageTitle>
      <Subtitle>Aula particular, pelo Google Meet. Horário de Brasília.</Subtitle>
    </>
  );
  if (!schedule || !ready) return <StudentShell>{header}</StudentShell>;

  const { prices, me } = schedule;
  const { hours } = draft;
  const minutes = minutesOf(draft);
  const mine = me ? upcomingOf(schedule, me) : [];
  const slots = findSlots(schedule, { service: 'aula', minutes });

  return (
    <StudentShell>
      {header}
      <FieldGroup label="Duração da aula">
        {(labelId) => (
          <Segmented
            labelledBy={labelId}
            value={hours}
            onChange={bookingActions.setHours}
            options={[1, 2, 3].map((h) => ({
              value: h,
              label: `${h}h, ${formatMoney(prices.lesson * h)}`,
            }))}
          />
        )}
      </FieldGroup>
      <MyMeetings schedule={schedule} />
      {slots.length ? (
        <SlotPicker
          now={schedule.now}
          lastMonth={lastMonth(schedule.now)}
          slots={slots}
          mine={mine}
          minutes={minutes}
          prices={prices}
          chosen={slot}
          onChoose={bookingActions.choose}
          legend={mine.length ? [{ mark: 'own', label: 'Seu encontro' }] : []}
          hours={hours}
        />
      ) : (
        <NoSlots other="mentoria" />
      )}
      <SelectionBar
        choice={
          slot && {
            title: `${formatDay(slot.start)}, ${formatTime(slot.start)}`,
            detail: `${formatDuration(minutes)}, ${formatMoney(priceOf(prices, slot.kind, minutes))}`,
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
        inside={[routes.pick('aula'), routes.form]}
        onLeave={() => bookingActions.choose(null)}
      />
    </StudentShell>
  );
}
