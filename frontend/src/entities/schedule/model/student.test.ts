import type { Meeting } from './meeting';
import { isPaused } from './student';

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 22, 15);
const noShow = (id: number, days: number, kind = 'free') =>
  ({ id, status: 'noshow', kind, start: now + days * DAY, email: 'Ana@Example.com' }) as Meeting;
const paused = (meetings: Meeting[], released: Record<string, number> = {}) =>
  isPaused({ now, meetings, released }, ' ana@example.com');

it('pauses after two missed free sessions, until the mentor releases', () => {
  const missed = [noShow(1, -40), noShow(2, -20)];
  expect(paused(missed)).toBe(true);
  expect(paused(missed, { 'ana@example.com': 2 })).toBe(false);
  expect(paused([noShow(1, -40), noShow(2, -20, 'lesson')])).toBe(false);
});
