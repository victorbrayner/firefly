import { nextRange, rangeErrors, weekCapacity } from './ranges';

const range = (start: string, end: string) => ({ start, end });

it('tells which range is wrong and why', () => {
  const errors = rangeErrors([range('09:00', '10:00'), range('15:00', '14:00')]);
  expect(errors).toEqual(['', 'O fim precisa ser depois do início.']);
});

it('counts how many sessions fit in the week, ignoring invalid ranges', () => {
  const week = [[], [range('12:00', '14:00'), range('19:00', '19:30')], [], [], [], [], []];
  expect(weekCapacity(week)).toBe(5);
  week[2] = [range('15:00', '14:00')] as never;
  expect(weekCapacity(week)).toBe(5);
});

it('suggests a range one hour after the last one, within the day', () => {
  expect(nextRange([])).toEqual(range('09:00', '10:00'));
  expect(nextRange([range('12:00', '14:00')])).toEqual(range('15:00', '16:00'));
  expect(nextRange([range('12:00', '22:00')])).toEqual(range('21:00', '22:00'));
});
