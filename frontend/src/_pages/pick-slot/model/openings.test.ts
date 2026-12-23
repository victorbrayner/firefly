import { openingSlots } from './openings';

it('places each start on its day in Brasília and goes up to the last released month', () => {
  const starts = ['2027-01-05T01:30:00.000Z'];
  const { slots, lastMonth } = openingSlots(
    { months: ['2026-12', '2027-02'], starts },
    '2026-12-22'
  );
  expect(slots).toEqual([
    { start: Date.parse(starts[0]), day: Date.parse('2027-01-04T00:00-03:00'), kind: 'free' },
  ]);
  expect(lastMonth).toBe(2);
});
