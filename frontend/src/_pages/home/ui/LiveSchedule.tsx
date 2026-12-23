'use client';

/* As partes da página inicial que dependem da agenda. Aparecem depois do resto, que não espera. */
import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Pulse, Tag } from 'design-system';
import {
  findSlots,
  KIND_NAMES,
  priceOf,
  upcomingOf,
  useSchedule,
  type Kind,
  type ScheduleState,
  type Service,
  type Slot,
} from '@/entities/schedule';
import { bookingActions } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { calendar, formatDay, formatMoney, formatPrice, formatTime } from '@/shared/lib';
import css from './home.module.css';

const hasOpenFree = (schedule: ScheduleState) =>
  Boolean(schedule.me) &&
  upcomingOf(schedule, schedule.me ?? '').some(({ kind }) => kind === 'free');

const freeSlots = (schedule: ScheduleState) =>
  hasOpenFree(schedule)
    ? []
    : findSlots(schedule, { service: 'mentoria', minutes: 30, kind: 'free' });

const BLANK = '\u00a0';
export const PremiumPrice = () => {
  const schedule = useSchedule();
  return schedule ? formatMoney(schedule.prices.premium) : BLANK;
};
export const LessonPrice = () => {
  const schedule = useSchedule();
  return schedule ? formatMoney(schedule.prices.lesson) : BLANK;
};

function nextByKind(schedule: ScheduleState) {
  const first = (service: Service, kind: Kind, minutes: number) =>
    findSlots(schedule, { service, kind, minutes })[0];
  const list: { service: Service; slot: Slot | undefined }[] = [
    { service: 'mentoria', slot: freeSlots(schedule)[0] },
    { service: 'mentoria', slot: first('mentoria', 'premium', 30) },
    { service: 'aula', slot: first('aula', 'lesson', 60) },
  ];
  return list.flatMap(({ service, slot }) => (slot ? [{ service, slot }] : []));
}

const Left = ({ count, children }: { count: number; children: ReactNode }) => (
  <p className={css.left} aria-live="polite">
    {count === 1 ? 'Resta ' : 'Restam '}
    <strong>{count === 1 ? '1 horário grátis' : `${count} horários grátis`}</strong> {children}
  </p>
);

export function NextSlots() {
  const router = useRouter();
  const schedule = useSchedule();
  useEffect(() => bookingActions.restart(), []);

  const title = (
    <h2>
      <Pulse />
      Próximos horários livres
    </h2>
  );
  if (!schedule)
    return (
      <>
        {title}
        <ul aria-hidden="true">
          {[1, 2, 3].map((i) => (
            <li key={i}>
              <span className={css.nextItem} data-ui="nextItem">
                <span>
                  <strong>{BLANK}</strong>
                  <small>{BLANK}</small>
                </span>
              </span>
            </li>
          ))}
        </ul>
      </>
    );

  const next = nextByKind(schedule);
  const week = freeSlots(schedule).filter(
    ({ start }) => start < schedule.now + 7 * calendar.DAY
  ).length;
  const book = (service: Service, slot: Slot) => {
    // Estes horários ainda são de demonstração: a mentoria é escolhida entre os reais.
    if (service === 'mentoria') return router.push(routes.pick(service));
    bookingActions.quick(service, slot);
    router.push(routes.form);
  };
  return (
    <>
      {title}
      {week > 0 && <Left count={week}>nos próximos 7 dias</Left>}
      {next.length ? (
        <ul>
          {next.map(({ service, slot }) => (
            <li key={slot.kind}>
              <button
                type="button"
                className={css.nextItem}
                data-ui="nextItem"
                onClick={() => book(service, slot)}
              >
                <span>
                  <strong>
                    {formatDay(slot.start)}, {formatTime(slot.start)}
                  </strong>
                  <small>{KIND_NAMES[slot.kind]}</small>
                </span>
                <Tag premium={slot.kind === 'premium'}>
                  {slot.kind === 'lesson'
                    ? `${formatMoney(schedule.prices.lesson)}/h`
                    : formatPrice(priceOf(schedule.prices, slot.kind, 30))}
                </Tag>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p>A agenda está cheia nos próximos 30 dias.</p>
      )}
    </>
  );
}

export function ClosingCall() {
  const schedule = useSchedule();
  const free = schedule && freeSlots(schedule)[0];
  return (
    <>
      <h2>Vamos conversar?</h2>
      <p>
        {free
          ? `O próximo horário grátis é ${formatDay(free.start).toLowerCase()}, às ${formatTime(free.start)}.`
          : 'Escolha o horário que funciona melhor para você.'}
      </p>
      <Button as={Link} variant="primary" href={routes.pick('mentoria')}>
        Escolher meu horário
      </Button>
    </>
  );
}
