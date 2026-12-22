import type { Meeting, Slot } from '@/entities/schedule';
import { firstDay, lastMonth, monthDays, placesByDay } from './month-view';

const at = (month: number, day: number, hour = 0) => Date.UTC(2026, month - 1, day, hour + 3);
const now = at(12, 22, 12);
const slot = (day: number, hour: number, kind: Slot['kind'] = 'free'): Slot => ({
  start: at(12, day, hour),
  day: at(12, day),
  kind,
});
const mine = [{ id: 9, start: at(12, 23, 14), kind: 'premium' } as Meeting];
const days = placesByDay([slot(24, 15, 'premium'), slot(24, 14)], mine);

it('starts on the first day with a free place, not on the one that only has my meeting', () => {
  expect(firstDay(days)).toBe(at(12, 24));
  expect(firstDay(placesByDay([], mine))).toBe(at(12, 23));
  expect(firstDay(new Map())).toBeNull();
});

it('draws the month with what each day has', () => {
  const month = monthDays(days, 0, now);
  expect(month.blanks).toBe(2); // 1º/12/2026 é terça
  expect(month.days).toHaveLength(31);
  expect(month.days[23].choice).toEqual({
    label: 'Quinta, 24 de dezembro, 2 horários',
    marks: ['free', 'premium'],
  });
  expect(month.days[22].choice?.marks).toEqual(['own']);
  expect(month.days[0].choice).toBeUndefined();
});

it('crosses the year', () => {
  expect(lastMonth(now)).toBe(1);
  expect(monthDays(days, 1, now).days[0].value).toBe(Date.UTC(2027, 0, 1, 3));
});
