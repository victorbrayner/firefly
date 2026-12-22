import { DayRangesSchema, type TimeRange, type Week } from 'contracts';
import { calendar } from '@/shared/lib';

const { toClock, toMinutes } = calendar;
const SESSION = 30;

/* Uma mensagem por faixa, vazia quando ela é válida. */
export function rangeErrors(ranges: TimeRange[]): string[] {
  const issues = DayRangesSchema.safeParse(ranges).error?.issues ?? [];
  return ranges.map((_, i) => issues.find(({ path }) => path[0] === i)?.message ?? '');
}

export const validRanges = (ranges: TimeRange[]) => {
  const errors = rangeErrors(ranges);
  return ranges.filter((_, i) => !errors[i]);
};

/* Quantas mentorias cabem na semana. Faixas inválidas não contam. */
export const weekCapacity = (week: Week) =>
  week
    .flatMap(validRanges)
    .reduce((sum, { start, end }) => sum + (toMinutes(end) - toMinutes(start)) / SESSION, 0);

/* Sugestão ao adicionar: uma hora depois da última faixa. */
export function nextRange(ranges: TimeRange[]): TimeRange {
  const lastEnd = Math.max(0, ...ranges.map(({ end }) => toMinutes(end)));
  const start = lastEnd ? Math.min(lastEnd + 60, 21 * 60) : 9 * 60;
  return { start: toClock(start), end: toClock(start + 60) };
}
