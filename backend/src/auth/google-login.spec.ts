import { Logger } from '@nestjs/common';
import { loadEnv } from '../config/env';
import { CALENDAR_SCOPE, DRIVE_SCOPE, GoogleLogin } from './google-login';

const env = loadEnv({
  DATABASE_URL: 'postgresql://localhost/unused',
  SITE_URL: 'https://firefly.test',
  MENTOR_EMAIL: 'mentor@example.com',
  GOOGLE_CLIENT_ID: 'client',
  GOOGLE_CLIENT_SECRET: 'secret',
  ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
  RESEND_API_KEY: 're_test',
  RESEND_URL: 'https://resend.test',
  EMAIL_FROM: 'firefly@example.com',
});
const google = new GoogleLogin(env);
const fetchMock = jest.spyOn(global, 'fetch');

const claims = {
  iss: 'https://accounts.google.com',
  aud: 'client',
  exp: Date.now() / 1000 + 60,
  nonce: 'nonce',
  email: 'Mentor@Example.com',
  email_verified: true,
};
const idToken = (value: object) =>
  `h.${Buffer.from(JSON.stringify(value)).toString('base64url')}.s`;
const answer = (body: object, status = 200) =>
  fetchMock.mockResolvedValue(Response.json(body, { status }));

beforeEach(() => jest.spyOn(Logger.prototype, 'warn').mockImplementation());

it('sends the mentor to Google asking for lasting calendar and backup access', () => {
  const url = new URL(google.authorizationUrl({ state: 's', nonce: 'n', askConsent: true }));
  expect(url.origin).toBe('https://accounts.google.com');
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    redirect_uri: 'https://firefly.test/mentor/entrar/retorno',
    access_type: 'offline',
    prompt: 'consent',
    scope: `openid email ${CALENDAR_SCOPE} ${DRIVE_SCOPE}`,
    state: 's',
    nonce: 'n',
  });
});

it('reads who signed in and what was granted', async () => {
  answer({
    id_token: idToken(claims),
    scope: `openid ${CALENDAR_SCOPE} ${DRIVE_SCOPE}`,
    refresh_token: 'refresh',
  });
  await expect(google.exchange('code', 'nonce')).resolves.toEqual({
    email: 'mentor@example.com',
    emailVerified: true,
    refreshToken: 'refresh',
    canUseCalendar: true,
    canUseDrive: true,
  });

  answer({ id_token: idToken({ ...claims, email_verified: 'false' }), scope: 'openid email' });
  await expect(google.exchange('code', 'nonce')).resolves.toMatchObject({
    emailVerified: false,
    canUseCalendar: false,
    canUseDrive: false,
  });
});

it.each([
  ['issuer', { iss: 'https://evil.example' }],
  ['audience', { aud: 'other' }],
  ['expiry', { exp: 1 }],
  ['nonce', { nonce: 'other' }],
])('refuses an identity with the wrong %s', async (_, wrong) => {
  answer({ id_token: idToken({ ...claims, ...wrong }), scope: CALENDAR_SCOPE });
  await expect(google.exchange('code', 'nonce')).rejects.toThrow('Google login failed');
});

it('refuses when Google rejects the code or does not answer', async () => {
  answer({ error: 'invalid_grant' }, 400);
  await expect(google.exchange('code', 'nonce')).rejects.toThrow('Google login failed');
  fetchMock.mockRejectedValue(new Error('offline'));
  await expect(google.exchange('code', 'nonce')).rejects.toThrow('Google login failed');
});
