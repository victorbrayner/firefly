import { windowsFor, type Range } from './week';

const range = (start: string, end: string, kind: Range['kind'] = 'free'): Range => ({
  start,
  end,
  kind,
});

it('joins neighbouring ranges for a lesson, but not for a mentoring session', () => {
  const ranges = [range('19:00', '20:00', 'premium'), range('18:00', '19:00')];
  expect(windowsFor(ranges, 'aula')).toEqual([{ start: 1080, end: 1200, kind: 'lesson' }]);
  expect(windowsFor(ranges, 'mentoria')).toHaveLength(2);
});
