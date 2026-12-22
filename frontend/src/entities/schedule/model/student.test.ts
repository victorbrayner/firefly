import type { Meeting } from './meeting';
import { isPaused, refuseFree } from './student';

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 22, 15);
const meeting = (id: number, status: Meeting['status'], days: number, kind = 'free') =>
  ({ id, status, kind, start: now + days * DAY, email: 'Ana@Example.com' }) as Meeting;
const records = (...meetings: Meeting[]) => ({
  now,
  meetings,
  released: {} as Record<string, number>,
});
const ask = (r: ReturnType<typeof records>, days = 2) =>
  refuseFree(r, ' ana@example.com', now + days * DAY);

it('accepts whoever has no history', () => {
  expect(ask(records())).toBeNull();
});

it('allows one free session booked at a time, but does not count paid ones', () => {
  expect(ask(records(meeting(7, 'confirmed', 3)))).toEqual({
    reason: 'alreadyBooked',
    meetingId: 7,
  });
  expect(ask(records(meeting(7, 'confirmed', 3, 'premium')))).toBeNull();
});

it('asks for 15 days between free sessions', () => {
  const history = records(meeting(1, 'attended', -5));
  expect(ask(history, 9)).toMatchObject({ reason: 'tooSoon' });
  expect(ask(history, 10)).toBeNull();
});

it('pauses after two missed free sessions, until the mentor releases', () => {
  const missed = records(meeting(1, 'noshow', -40), meeting(2, 'noshow', -20));
  expect(ask(missed)).toEqual({ reason: 'paused' });
  expect(isPaused({ ...missed, released: { 'ana@example.com': 2 } }, 'ana@example.com')).toBe(
    false
  );
  expect(ask(records(meeting(1, 'noshow', -40), meeting(2, 'noshow', -20, 'lesson')))).toBeNull();
});
