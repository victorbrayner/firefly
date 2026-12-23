import type { AgendaMeeting } from 'contracts';
import { groupByDay, timeAway } from './agenda';

/* Horário de Brasília. */
const at = (text: string) => Date.parse(`${text}:00-03:00`);

it('counts days in Brasilia, not hours', () => {
  const now = at('2027-01-08T22:30');
  expect(timeAway(at('2027-01-08T22:00'), now)).toBe('Agora');
  expect(timeAway(at('2027-01-08T23:00'), now)).toBe('Hoje');
  expect(timeAway(at('2027-01-09T09:00'), now)).toBe('Amanhã');
  expect(timeAway(at('2027-01-11T09:00'), now)).toBe('Daqui a 3 dias');
});

it('groups the meetings of each day', () => {
  const meeting = (id: string, text: string) =>
    ({ id, start: new Date(at(text)).toISOString() }) as AgendaMeeting;
  const days = groupByDay([
    meeting('a', '2027-01-08T09:00'),
    meeting('b', '2027-01-08T22:00'),
    meeting('c', '2027-01-09T09:00'),
  ]);
  expect(days.map(({ meetings }) => meetings.map(({ id }) => id))).toEqual([['a', 'b'], ['c']]);
});
