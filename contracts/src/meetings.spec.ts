import { StudentEmailSchema } from './meetings';

it('reads the same student from different ways of typing the e-mail', () => {
  expect(StudentEmailSchema.parse(' Ana@Example.com ')).toBe('ana@example.com');
});

it.each(['ana', 'ana@', 'ana@example', 'a b@example.com'])('refuses "%s"', (email) => {
  expect(StudentEmailSchema.safeParse(email).success).toBe(false);
});
