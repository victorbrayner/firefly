import type { BookedSession } from './booked-emails';
import { linkStudentEmail, noLinkMentorEmail } from './retry-emails';

const session: BookedSession = {
  id: '7f1b2c3d-0000-4000-8000-0123456789ab',
  start: new Date('2027-01-01T12:00:00.000Z'),
  end: new Date('2027-01-01T12:30:00.000Z'),
  revision: 2,
  name: 'Ana Souza',
  email: 'ana@example.com',
  answers: { stage: 'Júnior', firstTime: true, source: 'YouTube' },
  meetLink: 'https://meet.google.com/abc',
  title: 'Carreira em TI: Ana Souza e Victor Brayner',
};
const forMentor = { mentor: 'm@example.com', siteUrl: 'https://firefly.test', disconnected: false };

it('sends the student the link with everything about the meeting', () => {
  const { to, subject, html, text, attachment } = linkStudentEmail(session, 'https://firefly.test');
  expect([to, subject]).toEqual(['ana@example.com', 'Link do nosso encontro: 01/01 às 09:00']);
  for (const body of [html, text]) {
    expect(body).toContain('https://meet.google.com/abc');
    expect(body).toContain('09:00 às 09:30 (Brasília)');
    expect(body).toContain(`https://firefly.test/encontro/${session.id}`);
  }
  expect(attachment?.content).toContain('SEQUENCE:2');
});

it('tells the mentor what to do when the room is missing', () => {
  const { to, replyTo, text } = noLinkMentorEmail({ ...session, meetLink: null }, forMentor);
  expect([to, replyTo]).toEqual(['m@example.com', 'ana@example.com']);
  expect(text).toContain('https://meet.google.com/new');
  expect(text).not.toContain('perdeu o acesso');
});

it('asks for a new sign-in only when the authorization was lost', () => {
  const { text } = noLinkMentorEmail(session, { ...forMentor, disconnected: true });
  expect(text).toContain('perdeu o acesso');
  expect(text).toContain('https://firefly.test/mentor');
});
