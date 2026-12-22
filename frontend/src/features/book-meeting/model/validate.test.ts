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
