'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  FieldGroup,
  Note,
  Segmented,
  SelectionBar,
  Subtitle,
  type DayMark,
} from 'design-system';
import {
  findSlots,
  KIND_NAMES,
  priceOf,
  upcomingOf,
  useSchedule,
  type Service,
} from '@/entities/schedule';
import {
  bookingActions,
  BookingSteps,
  LeaveGuard,
  minutesOf,
  MyMeetings,
  useDraft,
} from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { formatDate, formatDay, formatDuration, formatMoney, formatTime } from '@/shared/lib';
import { PageTitle, StudentShell } from '@/shared/ui';
import { NoSlots } from './NoSlots';
import { SlotPicker } from './SlotPicker';

export function PickSlotPage({ service }: { service: Service }) {
  const router = useRouter();
  const schedule = useSchedule();
  const draft = useDraft();
  useEffect(() => bookingActions.start(service), [service]);
  const lesson = service === 'aula';
  const ready = draft.service === service && !draft.done;
  const slot = ready ? draft.slot : null;

  const header = (
    <>
      <BookingSteps current="Horário" paid={lesson || slot?.kind === 'premium'} />
      <PageTitle>{lesson ? 'Quando vai ser a sua aula?' : 'Quando vamos conversar?'}</PageTitle>
      <Subtitle>
        {lesson ? 'Aula particular' : 'Mentoria de carreira, 30 minutos'}, pelo Google Meet. Horário
        de Brasília.
      </Subtitle>
    </>
  );
  if (!schedule || !ready) return <StudentShell>{header}</StudentShell>;

  const { prices, me } = schedule;
  const { hours, freeFrom } = draft;
  const minutes = minutesOf(draft);
  const mine = me ? upcomingOf(schedule, me) : [];
  // Quem já tem uma grátis marcada só pode escolher horário pago.
  const onlyPaid = !lesson && mine.some(({ kind }) => kind === 'free');
  const filter = onlyPaid ? 'premium' : draft.filter;
  const everything = findSlots(schedule, {
    service,
    minutes,
    freeFrom,
    kind: onlyPaid ? 'premium' : undefined,
  });
  const slots =
    lesson || filter === 'all' ? everything : everything.filter(({ kind }) => kind === filter);
  const legend: { mark: DayMark; label: string }[] = [
    ...(!lesson && !onlyPaid ? [{ mark: 'free' as const, label: 'Grátis' }] : []),
    ...(!lesson ? [{ mark: 'premium' as const, label: 'Premium' }] : []),
    ...(mine.length ? [{ mark: 'own' as const, label: 'Seu encontro' }] : []),
  ];

  return (
    <StudentShell>
      {header}
      {lesson && (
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
      )}
      {freeFrom > 0 && (
        <Note>
          Mostrando horários grátis a partir de {formatDate(freeFrom)}, quando você poderá agendar
          de novo.
        </Note>
      )}
      <MyMeetings schedule={schedule} />
      {onlyPaid && (
        <Note>
          Dá para ter uma mentoria grátis por vez. Para conversar antes ou de novo, escolha um
          horário premium, por {formatMoney(prices.premium)}.
        </Note>
      )}
      {everything.length ? (
        <>
          {!lesson && !onlyPaid && (
            <Segmented
              label="Tipo de horário"
              value={filter}
              onChange={bookingActions.setFilter}
              options={[
                { value: 'all', label: 'Todos' },
                { value: 'free', label: 'Grátis' },
                { value: 'premium', label: `Premium, ${formatMoney(prices.premium)}` },
              ]}
            />
          )}
          <SlotPicker
            now={schedule.now}
            slots={slots}
            mine={mine}
            minutes={minutes}
            prices={prices}
            chosen={slot}
            onChoose={bookingActions.choose}
            legend={legend}
            filter={filter}
            hours={hours}
          />
        </>
      ) : (
        <NoSlots other={lesson ? 'mentoria' : 'aula'} />
      )}
      {slot && (
        <SelectionBar
          title={`${formatDay(slot.start)}, ${formatTime(slot.start)}`}
          detail={[
            slot.kind === 'lesson' ? formatDuration(minutes) : KIND_NAMES[slot.kind],
            slot.kind !== 'free' && formatMoney(priceOf(prices, slot.kind, minutes)),
          ]
            .filter(Boolean)
            .join(', ')}
          action={
            <Button variant="primary" onClick={() => router.push(routes.form)}>
              Continuar
            </Button>
          }
        />
      )}
      <LeaveGuard
        reason={slot && 'booking'}
        start={slot?.start ?? 0}
        inside={[routes.pick(service), routes.form]}
        onLeave={() => bookingActions.choose(null)}
      />
    </StudentShell>
  );
}
