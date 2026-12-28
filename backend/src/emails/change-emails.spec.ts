import type { BookedSession } from './booked-emails';
import {
  canceledByMentorEmail,
  canceledMentorEmail,
  canceledStudentEmail,
  movedMentorEmail,
  movedStudentEmail,
} from './change-emails';

const session: BookedSession = {
  id: '7f1b2c3d-0000-4000-8000-0123456789ab',
  start: new Date('2027-01-01T12:00:00.000Z'),
  end: new Date('2027-01-01T12:30:00.000Z'),
  revision: 2,
  name: 'Ana Souza',
  email: 'ana@example.com',
  answers: { stage: 'Júnior', firstTime: true, source: 'YouTube', motivation: 'Mudar de área' },
  meetLink: 'https://meet.google.com/abc',
  title: 'Carreira em TI: Ana Souza e Victor Brayner',
};
const site = { siteUrl: 'https://firefly.test' };
const mentor = { mentor: 'm@example.com', eventUpdated: true };
const failed = { ...mentor, eventUpdated: false };

it('sends the student the new time and a file that updates their calendar', () => {
  const { to, subject, html, text, attachment } = movedStudentEmail(session, site);
  expect([to, subject]).toEqual(['ana@example.com', 'Novo horário: 01/01 às 09:00']);
  for (const body of [html, text]) {
    expect(body).toContain('09:00 às 09:30 (Brasília)');
    expect(body).toContain('https://meet.google.com/abc');
    expect(body).toContain(`https://firefly.test/encontro/${session.id}`);
  }
  expect(attachment?.content).toContain('SEQUENCE:2');
});

it('sends every move, even back to an earlier time', () => {
  const again = { ...session, revision: 3 };
  expect(movedStudentEmail(again, site).key).not.toBe(movedStudentEmail(session, site).key);
});

it('shows the mentor both times', () => {
  const previous = new Date('2026-12-30T13:00:00.000Z');
  const { to, replyTo, text } = movedMentorEmail(session, previous, mentor);
  expect([to, replyTo]).toEqual(['m@example.com', 'ana@example.com']);
  expect(text).toContain('30/12 às 10:00');
  expect(text).toContain('09:00 às 09:30');
});

it('tells the student it is canceled, without the room', () => {
  const { subject, html, text } = canceledStudentEmail(session, site);
  expect(subject).toBe('Encontro cancelado: 01/01 às 09:00');
  expect(text).toContain('Nada foi cobrado');
  expect(html + text).not.toContain('meet.google.com');
});

it('asks the mentor to fix the event only when Google did not answer', () => {
  const warning = 'não pôde ser atualizado';
  expect(canceledMentorEmail(session, mentor).text).not.toContain(warning);
  expect(canceledMentorEmail(session, failed).text).toContain(warning);
  expect(movedMentorEmail(session, session.start, failed).text).toContain(warning);
});

it('apologizes when the mentor cancels, and invites the student back', () => {
  const { to, text } = canceledByMentorEmail(session, site);
  expect(to).toBe('ana@example.com');
  expect(text).toContain('precisei cancelar');
  expect(text).toContain('https://firefly.test/agendar/mentoria');
  expect(text).not.toContain('como você pediu');
});

it('offers only what can still be done: the time changes once', () => {
  const text = (revision: number) =>
    movedStudentEmail({ ...session, revision }, { siteUrl: 'https://firefly.test' }).text;
  expect(text(0)).toContain('Mude ou cancele');
  expect(text(1)).not.toContain('Mude ou');
  expect(text(1)).toContain('não dá para mudar de novo');
});
