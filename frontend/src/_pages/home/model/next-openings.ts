import { calendar } from '@/shared/lib';

const { DAY, startOfDay } = calendar;
export const SHOWN = 3;

/* Horários para decidir rápido: o primeiro de cada dia, para dar opção a quem não pode no
   mais próximo. `starts` já vem em ordem. */
export function nextOpenings(starts: string[], now: number) {
  const times = starts.map((text) => Date.parse(text));
  const opensDay = (time: number, i: number) =>
    i === 0 || startOfDay(time) !== startOfDay(times[i - 1]);
  const firsts = times.filter(opensDay);
  const others = times.filter((time, i) => !opensDay(time, i));
  return {
    next: [...firsts, ...others].slice(0, SHOWN).sort((a, b) => a - b),
    inWeek: times.filter((time) => time < now + 7 * DAY).length,
  };
}
