import type { Openings } from 'contracts';
import type { Slot } from '@/entities/schedule';
import { calendar } from '@/shared/lib';
import { monthOf } from './month-view';

const { fromDateInput, startOfDay } = calendar;

/* Horários da API no formato do calendário, que vai até o último mês liberado. */
export function openingSlots({ months, starts }: Openings, today: string) {
  const now = fromDateInput(today);
  const last = months.at(-1);
  const slots = starts.map((text): Slot => {
    const start = Date.parse(text);
    return { start, day: startOfDay(start), kind: 'free' };
  });
  return { now, slots, lastMonth: last ? monthOf(fromDateInput(`${last}-01`), now) : 0 };
}
