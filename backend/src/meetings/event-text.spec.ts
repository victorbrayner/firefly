import { eventText } from './event-text';

const answers = { stage: 'Júnior', firstTime: true, source: 'YouTube' } as const;
const person = { name: 'Ana', email: 'ana@example.com' };

it('gives the mentor what the student wrote', () => {
  expect(eventText({ ...person, answers })).toEqual({
    title: 'Carreira em TI: Ana e Victor Brayner',
    description:
      'E-mail: ana@example.com\nMomento: Júnior\nPrimeira vez: Sim\nComo ficou sabendo: YouTube',
  });
});

it('keeps what the student wrote from becoming a link', () => {
  const motivation = '<a href="https://example.com">Q&A</a>';
  expect(eventText({ ...person, answers: { ...answers, motivation } }).description).toContain(
    'Motivação: &lt;a href="https://example.com"&gt;Q&amp;A&lt;/a&gt;',
  );
});
