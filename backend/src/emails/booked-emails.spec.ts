import { mentorEmail, studentEmail, type BookedSession } from './booked-emails';

const session: BookedSession = {
  id: '7f1b2c3d-0000-4000-8000-0123456789ab',
  start: new Date('2027-01-01T12:00:00.000Z'),
  end: new Date('2027-01-01T12:30:00.000Z'),
  createdAt: new Date('2026-12-23T10:00:00.000Z'),
  name: 'Ana Souza',
  email: 'ana@example.com',
  answers: { stage: 'Júnior', firstTime: true, source: 'YouTube', motivation: 'Mudar\nde <área>' },
  meetLink: 'https://meet.google.com/abc',
  title: 'Carreira em TI: Ana Souza e Victor Brayner',
};
const page = `https://firefly.test/encontro/${session.id}`;
const toStudent = (change: Partial<BookedSession> = {}) =>
  studentEmail({ ...session, ...change }, 'https://firefly.test');

it('tells the student when, where, and how to change it', () => {
  const { to, subject, html, text, attachment } = toStudent();
  expect(to).toBe('ana@example.com');
  expect(subject).toBe('Está marcado: 01/01 às 09:00');
  for (const body of [html, text]) {
    expect(body).toContain('Oi, Ana!');
    expect(body).toContain('Sexta, 1º de janeiro');
    expect(body).toContain('09:00 às 09:30 (Brasília)');
    expect(body).toContain('https://meet.google.com/abc');
    expect(body).toContain(page);
  }
  expect(attachment?.filename).toBe('encontro.ics');
  const file = attachment?.content.replaceAll('\r\n ', '');
  expect(file).toContain('SUMMARY:Carreira em TI: Ana Souza e Victor Brayner');
  expect(file).toContain(page);
});

it('says the link comes later when the room is not ready', () => {
  const { text, attachment } = toStudent({ meetLink: null });
  expect(text).toContain('o link chega depois, por e-mail');
  expect(attachment?.content).toContain('LOCATION:Google Meet');
});

it('does not repeat a strange name to whoever owns the address', () => {
  const { html, text } = toStudent({ name: 'ganhe-dinheiro.com agora' });
  expect(html + text).not.toContain('ganhe-dinheiro');
});

it('gives the mentor the answers, as text only, and replies to the student', () => {
  const { to, replyTo, subject, html, text, attachment } = mentorEmail(session, 'm@example.com');
  expect([to, replyTo, attachment]).toEqual(['m@example.com', 'ana@example.com', undefined]);
  expect(subject).toBe('Nova mentoria: Ana Souza, 01/01 às 09:00');
  for (const answer of ['Júnior', 'Sim', 'YouTube', 'Motivação:\nMudar\nde <área>'])
    expect(text).toContain(answer);
  expect(html).toContain('Mudar<br>de &#60;área&#62;');
});
