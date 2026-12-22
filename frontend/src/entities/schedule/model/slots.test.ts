import type { Meeting } from './meeting';
import { findSlots } from './slots';
import type { Week } from './week';

const HOUR = 3_600_000;
const now = Date.UTC(2026, 11, 22, 15); // terça, 22/12/2026, meio-dia em Brasília
const at = (day: number, hour: number) => Date.UTC(2026, 11, day, hour + 3);
const week: Week = {
  3: [
    { start: '11:00', end: '13:00', kind: 'free' },
    { start: '19:00', end: '20:00', kind: 'premium' },
  ],
};
const agenda = { now, week, blocks: [], meetings: [] as Meeting[] };
const query = { service: 'mentoria', minutes: 30 } as const;
const busy = { id: 1, start: at(23, 19), minutes: 30, status: 'confirmed' } as Meeting;
const onDay23 = (a: typeof agenda, extra = {}) =>
  findSlots(a, { ...query, ...extra })
    .filter(({ start }) => start < at(24, 0))
    .map(({ start }) => (start - at(23, 0)) / HOUR);

it('offers half-hour starts from 24 hours to 30 days ahead', () => {
  expect(onDay23(agenda)).toEqual([12, 12.5, 19, 19.5]);
  const all = findSlots(agenda, query);
  expect(Math.max(...all.map(({ start }) => start))).toBeLessThanOrEqual(now + 30 * 24 * HOUR);
});

it('skips confirmed meetings, except the one being moved', () => {
  const taken = { ...agenda, meetings: [busy] };
  expect(onDay23(taken)).toEqual([12, 12.5, 19.5]);
  expect(onDay23(taken, { ignoreId: 1 })).toEqual([12, 12.5, 19, 19.5]);
  expect(onDay23({ ...agenda, meetings: [{ ...busy, status: 'canceled' }] })).toContain(19);
});

it('skips blocked days', () => {
  const blocked = { ...agenda, blocks: [{ first: at(23, 0), last: at(23, 0) }] as never[] };
  expect(onDay23(blocked)).toEqual([]);
});

it('filters by kind and holds free slots until the allowed date', () => {
  expect(onDay23(agenda, { kind: 'premium' })).toEqual([19, 19.5]);
  expect(onDay23(agenda, { freeFrom: at(24, 0) })).toEqual([19, 19.5]);
});

it('only offers a lesson where the whole duration fits', () => {
  expect(onDay23(agenda, { service: 'aula', minutes: 60 })).toEqual([12, 19]);
  expect(onDay23(agenda, { service: 'aula', minutes: 180 })).toEqual([]);
});
