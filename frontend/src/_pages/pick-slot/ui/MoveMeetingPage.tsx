'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, SelectionBar, Subtitle } from 'design-system';
import { findSlots, RULES, scheduleActions, useSchedule } from '@/entities/schedule';
import { LeaveGuard, type Choice } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDay, formatTime, useRedirect } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { lastMonth } from '../model/month-view';
import { NoSlots } from './NoSlots';
import { SlotPicker } from './SlotPicker';

export function MoveMeetingPage({ id }: { id: number }) {
  const router = useRouter();
  const schedule = useSchedule();
  const [slot, setSlot] = useState<Choice | null>(null);
  const meeting = schedule?.meetings.find((m) => m.id === id);
  const movable =
    schedule &&
    meeting?.status === 'confirmed' &&
    meeting.start - schedule.now >= RULES.changeLimit;
  useRedirect(Boolean(schedule) && !movable, meeting ? routes.meeting(id) : routes.home);
  if (!schedule || !meeting || !movable) return <StudentShell>{null}</StudentShell>;

  const { service, kind, minutes, start } = meeting;
  const slots = findSlots(schedule, { service, kind, minutes, ignoreId: id });
  const move = () => {
    if (!slot) return;
    scheduleActions.move(id, slot.start);
    router.replace(routes.meetingDone(id));
  };
  return (
    <StudentShell back={routes.meeting(id)}>
      <PageTitle>Escolha o novo horário</PageTitle>
      <Subtitle>
        Hoje está marcado para {formatDay(start).toLowerCase()}, às {formatTime(start)}. Horário de
        Brasília.
      </Subtitle>
      {slots.length ? (
        <SlotPicker
          now={schedule.now}
          lastMonth={lastMonth(schedule.now)}
          slots={slots}
          mine={[]}
          minutes={minutes}
          prices={schedule.prices}
          chosen={slot}
          onChoose={setSlot}
          legend={[]}
          filter={kind}
          hours={0}
        />
      ) : (
        <NoSlots />
      )}
      <SelectionBar
        choice={
          slot && {
            title: `${formatDay(slot.start)}, ${formatTime(slot.start)}`,
            detail: 'Sem custo para mudar',
          }
        }
        action={
          <Button variant="primary" onClick={move}>
            Confirmar novo horário
          </Button>
        }
      />
      <LeaveGuard
        reason={slot && 'move'}
        start={slot?.start ?? 0}
        inside={[]}
        onLeave={() => setSlot(null)}
      />
    </StudentShell>
  );
}
