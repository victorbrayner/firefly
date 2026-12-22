import { DayRangesSchema } from './availability';

const range = (start: string, end: string) => ({ start, end });
const wrong = (...ranges: { start: string; end: string }[]) =>
  DayRangesSchema.safeParse(ranges).error?.issues.map(({ path }) => path[0]) ?? [];

it('accepts ranges that only touch, in any order', () => {
  expect(wrong(range('14:00', '15:30'), range('12:00', '14:00'))).toEqual([]);
});

it('points at a range that does not end after it starts', () => {
  expect(wrong(range('09:00', '10:00'), range('14:00', '14:00'))).toEqual([1]);
});

it('points at both ranges that overlap', () => {
  expect(wrong(range('12:00', '14:00'), range('13:30', '15:00'), range('16:00', '17:00'))).toEqual([
    0, 1,
  ]);
});

it('does not blame a good range for one that is backwards', () => {
  expect(wrong(range('09:00', '18:00'), range('14:00', '12:00'))).toEqual([1]);
});

it.each(['9:00', '24:00', '09:15', ''])('refuses the time "%s"', (start) => {
  expect(DayRangesSchema.safeParse([range(start, '23:30')]).success).toBe(false);
});
