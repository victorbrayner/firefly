import { LoginResultSchema } from './auth';

it('only carries a token when the login was accepted', () => {
  const refused = { status: 'refused', reason: 'wrongAccount' };
  expect(LoginResultSchema.parse({ ...refused, token: 'x' })).toEqual(refused);
  expect(LoginResultSchema.safeParse({ status: 'ok' }).success).toBe(false);
});
