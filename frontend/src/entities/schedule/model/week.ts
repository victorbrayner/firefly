import { calendar } from '@/shared/lib';
import type { Kind, Service } from './meeting';

const { toMinutes } = calendar;

export type RangeKind = 'free' | 'premium';
export type Range = { start: string; end: string; kind: RangeKind };
/* Faixas de atendimento por dia da semana; 0 é domingo. */
export type Week = Record<number, Range[]>;

/* Uma mensagem por faixa, vazia quando ela é válida. */
export function rangeErrors(ranges: Range[]): string[] {
  return ranges.map((range, i) => {
    if (toMinutes(range.end) <= toMinutes(range.start))
      return 'O fim precisa ser depois do início.';
    const clash = ranges.some(
      (other, j) =>
        j !== i &&
        toMinutes(range.start) < toMinutes(other.end) &&
        toMinutes(other.start) < toMinutes(range.end)
    );
    return clash ? 'Esta faixa se sobrepõe a outra do mesmo dia.' : '';
  });
}

export type Window = { start: number; end: number; kind: Kind };

/* Períodos do dia em que cabe um encontro, em minutos. Faixas inválidas não contam. */
export function windowsFor(ranges: Range[], service: Service): Window[] {
  const errors = rangeErrors(ranges);
  const valid: Window[] = ranges
    .filter((_, i) => !errors[i])
    .map(({ start, end, kind }) => ({ start: toMinutes(start), end: toMinutes(end), kind }))
    .sort((a, b) => a.start - b.start);
  if (service === 'mentoria') return valid;
  // A aula ocupa qualquer faixa, então faixas encostadas viram uma só.
  return valid.reduce<Window[]>((merged, range) => {
    const last = merged.at(-1);
    if (last && last.end === range.start) last.end = range.end;
    else merged.push({ ...range, kind: 'lesson' });
    return merged;
  }, []);
}

/* Quantas mentorias de 30 minutos cabem na semana, por tipo. */
export function weekCapacity(week: Week) {
  const total = { free: 0, premium: 0 };
  Object.values(week).forEach((ranges) =>
    windowsFor(ranges, 'mentoria').forEach(({ start, end, kind }) => {
      if (kind !== 'lesson') total[kind] += Math.floor((end - start) / 30);
    })
  );
  return total;
}

/* Sugestão ao adicionar: uma hora depois da última faixa. */
export function nextRange(ranges: Range[]): Range {
  const lastEnd = Math.max(0, ...ranges.map(({ end }) => toMinutes(end)));
  const start = lastEnd ? Math.min(lastEnd + 60, 21 * 60) : 9 * 60;
  return { start: calendar.toClock(start), end: calendar.toClock(start + 60), kind: 'free' };
}
