import { validateForm } from './validate';

const person = { name: 'Ana', email: 'ana@example.com' };

it('lists the missing answers in screen order, for focus', () => {
  expect(Object.keys(validateForm('mentoria', {}))).toEqual([
    'name',
    'email',
    'stage',
    'firstTime',
    'source',
  ]);
  expect(Object.keys(validateForm('aula', {}))).toEqual(['name', 'email', 'topic']);
});

it('accepts a complete form', () => {
  expect(validateForm('aula', { ...person, topic: 'React' })).toEqual({});
  expect(
    validateForm('mentoria', { ...person, stage: 'Júnior', firstTime: 'Sim', source: 'YouTube' })
  ).toEqual({});
});

it.each(['ana', 'ana@', 'ana@example', 'a b@example.com'])('refuses the e-mail "%s"', (email) => {
  expect(validateForm('aula', { ...person, email, topic: 'x' })).toHaveProperty('email');
});

it('says when a text is longer than what fits', () => {
  const long = { ...person, name: 'a'.repeat(121), motivation: 'b'.repeat(1001) };
  const answers = { stage: 'Júnior', firstTime: 'Sim', source: 'YouTube' };
  expect(Object.keys(validateForm('mentoria', { ...long, ...answers }))).toEqual([
    'name',
    'motivation',
  ]);
});

it('refuses a link in place of the name', () => {
  const form = { ...person, name: 'https://example.com', topic: 'x' };
  expect(validateForm('aula', form)).toHaveProperty('name');
});
