import { calendar } from '@/shared/lib';
import type { Kind, Service } from './meeting';

const { toMinutes } = calendar;

export type RangeKind = 'free' | 'premium';
export type Range = { start: string; end: string; kind: RangeKind };
/* Faixas de atendimento por dia da semana; 0 é domingo. */
export type Week = Record<number, Range[]>;

export type Window = { start: number; end: number; kind: Kind };

/* Períodos do dia em que cabe um encontro, em minutos. */
export function windowsFor(ranges: Range[], service: Service): Window[] {
  const valid: Window[] = ranges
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
