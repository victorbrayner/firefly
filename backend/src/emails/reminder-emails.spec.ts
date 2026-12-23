import type { BookedSession } from './booked-emails';
import { reminderEmail } from './reminder-emails';

const session: BookedSession = {
  id: '7f1b2c3d-0000-4000-8000-0123456789ab',
  start: new Date('2027-01-05T12:00:00.000Z'),
  end: new Date('2027-01-05T12:30:00.000Z'),
  revision: 1,
  name: 'Ana Souza',
  email: 'ana@example.com',
  answers: { stage: 'Júnior', firstTime: true, source: 'YouTube' },
  meetLink: 'https://meet.google.com/abc',
  title: 'Carreira em TI: Ana Souza e Victor Brayner',
};
const at = (text: string) => ({ siteUrl: 'https://firefly.test', now: new Date(`${text}-03:00`) });
const dayBefore = at('2027-01-04T09:00:00');
const hourBefore = at('2027-01-05T08:00:00');

it('says the day the way people do, counted in Brasilia', () => {
  expect(reminderEmail('day', session, dayBefore).subject).toBe('Amanhã às 09:00: nosso encontro');
  expect(reminderEmail('hour', session, hourBefore).subject).toBe('Hoje às 09:00: nosso encontro');
});

it('brings the room and the page of the meeting, in both', () => {
  for (const [kind, context] of [['day', dayBefore] as const, ['hour', hourBefore] as const]) {
    const { to, html, text } = reminderEmail(kind, session, context);
    expect(to).toBe('ana@example.com');
    for (const body of [html, text]) {
      expect(body).toContain('https://meet.google.com/abc');
      expect(body).toContain(`https://firefly.test/encontro/${session.id}`);
    }
  }
});

it('says the link comes later when there is no room yet', () => {
  const { text } = reminderEmail('hour', { ...session, meetLink: null }, hourBefore);
  expect(text).toContain('o link chega em outro e-mail');
});

it('is a new message for each reminder and each time chosen', () => {
  const keys = [
    reminderEmail('day', session, dayBefore),
    reminderEmail('hour', session, hourBefore),
    reminderEmail('day', { ...session, revision: 2 }, dayBefore),
  ].map(({ key }) => key);
  expect(new Set(keys).size).toBe(3);
});
