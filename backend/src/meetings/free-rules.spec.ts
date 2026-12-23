import { refuseFree, type PastSession } from './free-rules';

const at = (day: string, clock = '12:00') => new Date(`${day}T${clock}:00-03:00`);
const now = at('2027-01-20');
const session = (day: string, attendance: PastSession['attendance'] = null): PastSession => ({
  start: at(day),
  end: at(day, '12:30'),
  attendance,
  forgivenAt: null,
});
const ask = (day: string, ...history: PastSession[]) => refuseFree(history, at(day, '09:00'), now);

it('accepts whoever has no history', () => {
  expect(ask('2027-01-22')).toBeNull();
});

it('allows one session booked at a time', () => {
  expect(ask('2027-03-01', session('2027-01-25'))).toEqual({ reason: 'alreadyBooked' });
});

it('asks for 15 days since the last session, counted in whole days', () => {
  const tooSoon = { reason: 'tooSoon', from: '2027-01-30' };
  const history = [session('2026-12-01', 'attended'), session('2027-01-15', 'attended')];
  expect(ask('2027-01-29', ...history)).toEqual(tooSoon);
  // O 15º dia vale desde cedo, mesmo que o último encontro tenha sido ao meio-dia.
  expect(ask('2027-01-30', ...history)).toBeNull();
  expect(ask('2027-01-29', session('2027-01-15'))).toEqual(tooSoon);
});

it('pauses after two missed sessions; a single one does not hold the student', () => {
  expect(ask('2027-01-22', session('2027-01-15', 'noshow'))).toBeNull();
  expect(
    ask('2027-01-22', session('2026-10-01', 'noshow'), session('2026-12-01', 'noshow')),
  ).toEqual({ reason: 'paused' });
});

it('gives a released student two new chances', () => {
  const forgiven = (day: string) => ({ ...session(day, 'noshow'), forgivenAt: at('2027-01-01') });
  const history = [forgiven('2026-10-01'), forgiven('2026-12-01'), session('2027-01-05', 'noshow')];
  expect(ask('2027-01-22', ...history)).toBeNull();
  expect(ask('2027-01-22', ...history, session('2027-01-10', 'noshow'))).toEqual({
    reason: 'paused',
  });
});
