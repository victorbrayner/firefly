'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { MonthCalendar, prefersStill, SlotButton, SlotGrid, type DayMark } from 'design-system';
import { priceOf, type Meeting, type Prices, type Slot } from '@/entities/schedule';
import type { Choice } from '@/features/book-meeting';
import { routes } from '@/shared/config';
import { calendar, formatDay, formatMonth, formatPrice, formatTime } from '@/shared/lib';
import {
  firstDay,
  monthBounds,
  monthDays,
  monthOf,
  placesByDay,
  type Place,
} from '../model/month-view';
import css from './pick-slot.module.css';
import { usePickerMotion } from './usePickerMotion';

type Props = {
  now: number;
  // Último mês que o calendário mostra, contado do atual.
  lastMonth: number;
  slots: Slot[];
  mine: Meeting[];
  minutes: number;
  // Sem preços, todo horário é grátis.
  prices?: Prices;
  chosen: Choice | null;
  onChoose: (slot: Choice) => void;
  legend: { mark: DayMark; label: string }[];
  // Mudam a lista inteira: servem à animação.
  filter?: string;
  hours?: number;
};

export function SlotPicker(props: Props) {
  const { now, lastMonth, slots, mine, minutes, prices, chosen, onChoose, legend } = props;
  const { filter = '', hours = 0 } = props;
  const days = placesByDay(slots, mine);
  const [wanted, setWanted] = useState<number | null>(null);
  const [viewed, setViewed] = useState<number | null>(null);

  // O dia pedido pode ter saído da lista (troca de filtro ou de duração). Sem ele, vale o do
  // horário escolhido, que ao recarregar só chega depois da primeira pintura.
  const chosenDay = chosen && calendar.startOfDay(chosen.start);
  const day = [wanted, chosenDay].find((d) => d !== null && days.has(d)) ?? firstDay(days);
  const month = viewed ?? (day === null ? 0 : monthOf(day, now));

  const root = useRef<HTMLDivElement>(null);
  const times = useRef<HTMLElement>(null);
  usePickerMotion(root, { filter, hours, day, slot: chosen?.start ?? null });

  const selectDay = (value: number) => {
    setWanted(value);
    setViewed(monthOf(value, now));
    // No celular os horários ficam abaixo do calendário.
    if (matchMedia('(max-width: 860px)').matches)
      requestAnimationFrame(() =>
        times.current?.scrollIntoView({ behavior: prefersStill() ? 'auto' : 'smooth' })
      );
  };
  /* Ao mudar de mês, o dia escolhido acompanha o que está à vista. */
  const showMonth = (next: number) => {
    setViewed(next);
    const { first, end } = monthBounds(next, now);
    const inside = firstDay(days, first, end);
    if (inside !== null && (day === null || day < first || day >= end)) setWanted(inside);
  };

  const places = (day !== null && days.get(day)) || [];
  return (
    <div className={css.month} ref={root}>
      <MonthCalendar
        title={formatMonth(monthBounds(month, now).first)}
        month={month}
        {...monthDays(days, month, now)}
        selected={day}
        onSelect={selectDay}
        onPrevious={month > 0 ? () => showMonth(month - 1) : undefined}
        onNext={month < lastMonth ? () => showMonth(month + 1) : undefined}
        legend={legend}
      />
      <section aria-live="polite" ref={times}>
        <h2>{day === null ? 'Nenhum horário deste tipo' : formatDay(day)}</h2>
        <SlotGrid>
          {places.map((place) => (
            <PlaceButton
              key={place.start}
              place={place}
              minutes={minutes}
              prices={prices}
              selected={chosen?.start === place.start}
              onChoose={onChoose}
            />
          ))}
        </SlotGrid>
      </section>
    </div>
  );
}

function PlaceButton({
  place: { start, kind, mine },
  minutes,
  prices,
  selected,
  onChoose,
}: Pick<Props, 'minutes' | 'prices' | 'onChoose'> & { place: Place; selected: boolean }) {
  const time = formatTime(start);
  if (mine)
    return (
      <SlotButton as={Link} href={routes.meeting(mine)} time={time} detail="Seu horário" own />
    );
  return (
    <SlotButton
      time={time}
      detail={
        kind === 'lesson'
          ? `até ${formatTime(start + minutes * calendar.MINUTE)}`
          : formatPrice(prices ? priceOf(prices, kind, minutes) : 0)
      }
      premium={kind === 'premium'}
      aria-pressed={selected}
      onClick={() => onChoose({ start, kind })}
    />
  );
}
