import { nextRange, rangeErrors, weekCapacity, windowsFor, type Range } from './week';

const range = (start: string, end: string, kind: Range['kind'] = 'free'): Range => ({
  start,
  end,
  kind,
});

describe('rangeErrors', () => {
  it('accepts ranges that only touch', () => {
    expect(rangeErrors([range('12:00', '14:00'), range('14:00', '15:00')])).toEqual(['', '']);
  });
  it('flags an end that is not after the start', () => {
    expect(rangeErrors([range('14:00', '14:00')])[0]).toMatch('depois do início');
  });
  it('flags both ranges that overlap', () => {
    const errors = rangeErrors([range('12:00', '14:00'), range('13:30', '15:00')]);
    expect(errors.every((error) => error.includes('sobrepõe'))).toBe(true);
  });
});

it('joins neighbouring ranges for a lesson, but not for a mentoring session', () => {
  const ranges = [range('19:00', '20:00', 'premium'), range('18:00', '19:00')];
  expect(windowsFor(ranges, 'aula')).toEqual([{ start: 1080, end: 1200, kind: 'lesson' }]);
  expect(windowsFor(ranges, 'mentoria')).toHaveLength(2);
});

it('counts how many sessions fit in the week, ignoring invalid ranges', () => {
  const week = {
    1: [range('12:00', '14:00'), range('19:00', '19:45', 'premium')],
    2: [range('15:00', '14:00')],
  };
  expect(weekCapacity(week)).toEqual({ free: 4, premium: 1 });
});

it('suggests a range one hour after the last one, within the day', () => {
  expect(nextRange([])).toEqual(range('09:00', '10:00'));
  expect(nextRange([range('12:00', '14:00')])).toEqual(range('15:00', '16:00'));
  expect(nextRange([range('12:00', '22:00')])).toEqual(range('21:00', '22:00'));
});
