import { LoginStartSchema } from 'contracts';
import { createFetchHandler, type FetchHandler } from '../src/serverless';

// Requer Postgres com migrations aplicadas (docker compose ou pnpm db:migrate).
describe('Serverless handler (e2e)', () => {
  const apiKey = 'k'.repeat(32);
  let handler: FetchHandler;

  const call = (path: string, init: RequestInit = {}) =>
    handler.fetch(
      new Request(`https://firefly.test${path}`, {
        ...init,
        headers: { 'x-api-key': apiKey, 'content-type': 'application/json', ...init.headers },
      }),
    );

  beforeAll(() => {
    handler = createFetchHandler({ basePath: '/api', apiKey });
  });

  afterAll(async () => {
    await handler.close();
  });

  it('answers /api/health through NestJS', async () => {
    const response = await call('/api/health');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('starts the login, which reads the database', async () => {
    const response = await call('/api/auth/google/start', { method: 'POST' });

    expect(response.status).toBe(200);
    expect(LoginStartSchema.safeParse(await response.json()).success).toBe(true);
  });

  it('keeps the status of invalid requests', async () => {
    const response = await call('/api/auth/google/finish', { method: 'POST', body: '{"code":""}' });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ message: 'Validation failed' });
  });

  it('answers 404 outside the base path and on unknown routes', async () => {
    expect((await call('/apihealth')).status).toBe(404);
    expect((await call('/api/nao-existe')).status).toBe(404);
  });

  it('passes the session header on and keeps its refusal', async () => {
    const headers = { authorization: 'Bearer invented' };
    expect((await call('/api/auth/session', { headers })).status).toBe(401);
  });

  it.each([{ 'x-api-key': '' }, { 'x-api-key': 'x'.repeat(32) }])(
    'rejects requests without the right key',
    async (headers) => {
      expect((await call('/api/health', { headers })).status).toBe(401);
    },
  );

  it('refuses to start without a key', () => {
    expect(() => createFetchHandler({ basePath: '/api', apiKey: undefined })).toThrow(/API_KEY/);
  });
});
