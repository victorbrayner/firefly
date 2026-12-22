import { RELEASE_MONTHS_AHEAD } from 'contracts';
import { calendar, formatMonth } from '@/shared/lib';

const { fromDateInput, toDateInput } = calendar;
const firstDay = (month: string) => fromDateInput(`${month}-01`);

export type MonthStatus = { month: string; name: string; released: boolean; next: boolean };

/* O mês atual e os que já podem ser liberados. O próximo é o que vem depois do último liberado. */
export function monthsToShow(today: string, released: string[]): MonthStatus[] {
  const { year, month } = calendar.dateParts(fromDateInput(today));
  const months = Array.from({ length: RELEASE_MONTHS_AHEAD + 1 }, (_, i) =>
    toDateInput(calendar.dayOf(year, month + i, 1)).slice(0, 7)
  );
  const last = released.at(-1) ?? '';
  const next = months.find((item) => item > last);
  return months.map((item) => ({
    month: item,
    name: formatMonth(firstDay(item)),
    released: released.includes(item),
    next: item === next,
  }));
}
