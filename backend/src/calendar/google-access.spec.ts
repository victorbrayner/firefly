import { Logger } from '@nestjs/common';
import { seal } from '../auth/secret-box';
import type { Env } from '../config/env';
import type { PrismaService } from '../prisma/prisma.service';
import { GoogleAccess } from './google-access';

const key = Buffer.alloc(32, 'k');
const email = 'mentor@example.com';
const env = {
  ENCRYPTION_KEY: key,
  MENTOR_EMAIL: email,
  GOOGLE_TOKEN_URL: 'https://token.test',
} as Env;
const fetchMock = jest.spyOn(global, 'fetch');
const googleAccount = { findUnique: jest.fn(), deleteMany: jest.fn() };
const create = () => new GoogleAccess(env, { googleAccount } as unknown as PrismaService);

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(Logger.prototype, 'warn').mockImplementation();
});

it('renews the access with the stored authorization and reuses it while valid', async () => {
  googleAccount.findUnique.mockResolvedValue({ refreshToken: seal('refresh', key, email) });
  fetchMock.mockImplementation(async () =>
    Response.json({ access_token: 'access', expires_in: 3600 }),
  );
  const access = create();
  await expect(access.token()).resolves.toBe('access');
  await access.token();
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(String(fetchMock.mock.calls[0][1]?.body)).toContain('refresh_token=refresh');
  access.forget();
  await access.token();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

it('drops an authorization that no longer works, so the next login asks for another', async () => {
  const revoked = seal('refresh', key, email);
  googleAccount.findUnique.mockResolvedValueOnce({ refreshToken: revoked });
  fetchMock.mockResolvedValueOnce(Response.json({ error: 'invalid_grant' }, { status: 400 }));
  await expect(create().token()).rejects.toMatchObject({ reason: 'disconnected' });
  expect(googleAccount.deleteMany).toHaveBeenCalledWith({
    where: { email, refreshToken: revoked },
  });

  googleAccount.findUnique.mockResolvedValueOnce({
    refreshToken: seal('refresh', Buffer.alloc(32), email),
  });
  await expect(create().token()).rejects.toMatchObject({ reason: 'disconnected' });
  expect(googleAccount.deleteMany).toHaveBeenCalledTimes(2);
});

it('keeps the authorization when Google is only out of service', async () => {
  googleAccount.findUnique.mockResolvedValue({ refreshToken: seal('refresh', key, email) });
  fetchMock.mockResolvedValueOnce(new Response('', { status: 503 }));
  await expect(create().token()).rejects.toMatchObject({ reason: 'failed' });
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await expect(create().token()).rejects.toMatchObject({ reason: 'failed' });
  expect(googleAccount.deleteMany).not.toHaveBeenCalled();
});
