import { calendar, formatDay, formatPeriod, formatTime } from '@/shared/lib';

const { startOfDay } = calendar;

/* "Quarta, 6 de janeiro, 14:00 às 15:30" ou "Quarta, 6 de janeiro, dia inteiro". */
export function describePeriod(start: number, end: number): string {
  const [first, last] = [startOfDay(start), startOfDay(end - 1)];
  if (start === first && end === startOfDay(end))
    return `${formatPeriod(first, last)}, dia inteiro`;
  if (first === last) return `${formatDay(start)}, ${formatTime(start)} às ${formatTime(end)}`;
  return `${formatDay(start)}, ${formatTime(start)} até ${formatDay(end)}, ${formatTime(end)}`;
}
