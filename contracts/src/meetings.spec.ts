import { StudentEmailSchema, StudentNameSchema } from './meetings';

it('reads the same student from different ways of typing the e-mail', () => {
  expect(StudentEmailSchema.parse(' Ana@Example.com ')).toBe('ana@example.com');
});

it.each(['ana', 'ana@', 'ana@example', 'a b@example.com'])('refuses "%s"', (email) => {
  expect(StudentEmailSchema.safeParse(email).success).toBe(false);
});

it.each(['José d’Ávila-Souza Jr.', '李小龍', 'Ana J. R. Lima', 'J.R.Lima'])(
  'accepts the name "%s"',
  (name) => {
    expect(StudentNameSchema.safeParse(name).success).toBe(true);
  }
);

it.each([
  'https://example.com',
  'Ana\nBcc: x',
  'ana@example.com',
  'www.golpe.com pague aqui',
  'golpe.com',
  'Ana\u200bLima',
])('refuses "%s"', (name) => {
  expect(StudentNameSchema.safeParse(name).success).toBe(false);
});
