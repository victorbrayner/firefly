import { stageOf } from './stage';

const HOUR = 3_600_000;
const start = Date.UTC(2027, 0, 8, 12);
const meeting = {
  id: 'x',
  start: new Date(start).toISOString(),
  end: new Date(start + HOUR / 2).toISOString(),
  meetLink: null,
  emailed: true,
  moved: false,
  canceled: false,
};

it('closes changes exactly 24 hours before', () => {
  expect(stageOf(meeting, start - 24 * HOUR)).toBe('open');
  expect(stageOf(meeting, start - 24 * HOUR + 1)).toBe('late');
});

it('is over only when it ends, and canceled whatever the time', () => {
  expect(stageOf(meeting, start + 1)).toBe('late');
  expect(stageOf(meeting, start + HOUR / 2)).toBe('over');
  expect(stageOf({ ...meeting, canceled: true }, start - 48 * HOUR)).toBe('canceled');
});
