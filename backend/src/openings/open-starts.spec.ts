import type { Week } from 'contracts';
import { openStarts, type Agenda } from './open-starts';

const at = (time: string) => new Date(`${time}:00-03:00`);
// Quarta-feira, meio-dia, em Brasília.
const now = at('2026-12-30T12:00');
const thursday = [{ start: '11:00', end: '13:00' }];
const week: Week = [[], [], [], [], thursday, [], []];
const agenda: Agenda = { now, week, months: ['2026-12'], blocks: [], busy: [] };

const show = (change: Partial<Agenda> = {}) =>
  openStarts({ ...agenda, ...change }).map((start) =>
    new Date(+start - 3 * 3_600_000).toISOString().slice(5, 16).replace('T', ' '),
  );

it('starts 24 hours from now and fits whole sessions in the range', () => {
  expect(show()).toEqual(['12-31 12:00', '12-31 12:30']);
});

it('shows only released months', () => {
  expect(show({ months: [] })).toEqual([]);
  const january = show({ months: ['2027-01'] });
  expect(january[0]).toBe('01-07 11:00');
  expect(january).toHaveLength(4 * 4);
  expect(january[january.length - 1]).toBe('01-28 12:30');
});

it('skips blocked days, both ends included', () => {
  const blocks = [{ first: '2027-01-07', last: '2027-01-14' }];
  expect(show({ months: ['2027-01'], blocks })[0]).toBe('01-21 11:00');
});

it('skips what overlaps a commitment, but not what only touches it', () => {
  const months = ['2027-01'];
  const first = (busy: Agenda['busy']) =>
    show({ months, busy }).filter((start) => start.startsWith('01-07'));
  expect(first([{ start: at('2027-01-07T11:30'), end: at('2027-01-07T12:00') }])).toEqual([
    '01-07 11:00',
    '01-07 12:00',
    '01-07 12:30',
  ]);
  expect(first([{ start: at('2027-01-07T11:45'), end: at('2027-01-07T12:10') }])).toEqual([
    '01-07 11:00',
    '01-07 12:30',
  ]);
  expect(first([{ start: at('2027-01-07T00:00'), end: at('2027-01-08T00:00') }])).toEqual([]);
});
