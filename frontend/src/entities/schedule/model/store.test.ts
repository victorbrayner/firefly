import type { Meeting } from './meeting';
import { refundsOnCancel, scheduleActions } from './store';

const HOUR = 3_600_000;
const paid = { price: 35, start: 100 * HOUR } as Meeting;

describe('refundsOnCancel', () => {
  it('gives the money back up to 24 hours before', () => {
    expect(refundsOnCancel(paid, 'student', 76 * HOUR)).toBe(true);
    expect(refundsOnCancel(paid, 'student', 76 * HOUR + 1)).toBe(false);
  });
  it('always gives it back when the mentor cancels', () => {
    expect(refundsOnCancel(paid, 'mentor', 99 * HOUR)).toBe(true);
  });
  it('has nothing to refund on a free session', () => {
    expect(refundsOnCancel({ ...paid, price: 0 }, 'mentor', 0)).toBe(false);
  });
});

it('marks attendance and undoes it', () => {
  const { id } = scheduleActions
    .read()
    .meetings.find(({ status, start }) => status === 'confirmed' && start < Date.now())!;
  const status = () => scheduleActions.read().meetings.find((m) => m.id === id)?.status;
  scheduleActions.markAttendance(id, 'noshow');
  expect(status()).toBe('noshow');
  expect(scheduleActions.read().marked).toContain(id);
  scheduleActions.undoAttendance(id);
  expect(status()).toBe('confirmed');
  expect(scheduleActions.read().marked).not.toContain(id);
});
