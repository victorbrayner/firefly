import type { CalendarDay, DayMark } from 'design-system';
import { RULES, type Meeting, type Slot } from '@/entities/schedule';
import { calendar, formatDay, plural } from '@/shared/lib';

const { dateParts, dayOf, startOfDay } = calendar;

/* Um lugar no dia: horário livre ou encontro que já é da pessoa. */
export type Place = Slot & { mine?: number };

export function placesByDay(slots: Slot[], mine: Meeting[]): Map<number, Place[]> {
  const own = mine.map(({ id, start, kind }) => ({
    start,
    kind,
    day: startOfDay(start),
    mine: id,
  }));
  const days = new Map<number, Place[]>();
  [...slots, ...own]
    .sort((a, b) => a.start - b.start)
    .forEach((place) => days.set(place.day, [...(days.get(place.day) ?? []), place]));
  return days;
}

/* Dia inicial: o primeiro com horário livre, não o que só tem o encontro da pessoa. */
export function firstDay(days: Map<number, Place[]>, from = 0, to = Infinity): number | null {
  const seen = [...days].filter(([day]) => day >= from && day < to);
  return (seen.find(([, places]) => places.some(({ mine }) => !mine)) ?? seen[0])?.[0] ?? null;
}

/* Meses contados a partir do mês atual, que é o 0. */
export function monthOf(time: number, now: number) {
  const [a, b] = [dateParts(time), dateParts(now)];
  return (a.year - b.year) * 12 + a.month - b.month;
}
export const lastMonth = (now: number) => monthOf(now + RULES.maxAdvance, now);

export function monthBounds(month: number, now: number) {
  const { year, month: current } = dateParts(now);
  return { first: dayOf(year, current + month, 1), end: dayOf(year, current + month + 1, 1) };
}

function describe(day: number, places: Place[]) {
  const free = places.filter(({ mine }) => !mine).length;
  const own = free < places.length ? ', seu encontro é neste dia' : '';
  return `${formatDay(day)}, ${plural(free, 'horário', 'horários')}${own}`;
}

export function monthDays(
  days: Map<number, Place[]>,
  month: number,
  now: number
): { blanks: number; days: CalendarDay[] } {
  const { first, end } = monthBounds(month, now);
  const list: CalendarDay[] = [];
  for (let day = first; day < end; day += calendar.DAY) {
    const places = days.get(day);
    list.push({
      value: day,
      number: dateParts(day).day,
      choice: places && {
        label: describe(day, places),
        marks: [...new Set(places.map(({ mine, kind }): DayMark => (mine ? 'own' : kind)))],
      },
    });
  }
  return { blanks: dateParts(first).weekday, days: list };
}
