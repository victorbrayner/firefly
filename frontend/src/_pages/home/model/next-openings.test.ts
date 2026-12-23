import { nextOpenings } from './next-openings';

/* Horário de Brasília. */
const at = (text: string) => new Date(`${text}:00-03:00`).toISOString();
const now = Date.parse(at('2027-01-04T12:00'));
const pick = (...starts: string[]) => {
  const { next, inWeek } = nextOpenings(starts.map(at), now);
  return { next: next.map((start) => new Date(start).toISOString()), inWeek };
};

it('shows the first time of each of the next days', () => {
  const starts = ['2027-01-06T09:00', '2027-01-06T22:00', '2027-01-07T09:00', '2027-01-08T10:00'];
  expect(pick(...starts, '2027-01-12T09:00')).toEqual({
    next: [at('2027-01-06T09:00'), at('2027-01-07T09:00'), at('2027-01-08T10:00')],
    inWeek: 4,
  });
});

it('completes with other times when there are few days, in order', () => {
  expect(pick('2027-01-06T09:00', '2027-01-06T09:30', '2027-01-20T09:00')).toEqual({
    next: [at('2027-01-06T09:00'), at('2027-01-06T09:30'), at('2027-01-20T09:00')],
    inWeek: 2,
  });
  expect(pick()).toEqual({ next: [], inWeek: 0 });
});
