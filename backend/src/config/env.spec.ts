import { loadEnv } from './env';

describe('loadEnv', () => {
  const validEnv = {
    DATABASE_URL: 'postgresql://postgres:dev@localhost:5432/postgres',
    MENTOR_EMAIL: 'Mentor@Example.com',
    GOOGLE_CLIENT_ID: 'client',
    GOOGLE_CLIENT_SECRET: 'secret',
    ENCRYPTION_KEY: Buffer.alloc(32).toString('base64'),
    RESEND_API_KEY: 're_key',
  };

  it('applies defaults for optional variables', () => {
    expect(loadEnv(validEnv)).toEqual({
      NODE_ENV: 'development',
      PORT: 8000,
      DATABASE_URL: validEnv.DATABASE_URL,
      CORS_ORIGIN: 'http://localhost:3000',
      SITE_URL: 'http://localhost:3000',
      MENTOR_EMAIL: 'mentor@example.com',
      GOOGLE_CLIENT_ID: 'client',
      GOOGLE_CLIENT_SECRET: 'secret',
      GOOGLE_AUTH_URL: 'https://accounts.google.com/o/oauth2/v2/auth',
      GOOGLE_TOKEN_URL: 'https://oauth2.googleapis.com/token',
      GOOGLE_CALENDAR_URL: 'https://www.googleapis.com/calendar/v3',
      GOOGLE_DRIVE_URL: 'https://www.googleapis.com',
      ENCRYPTION_KEY: Buffer.alloc(32),
      RESEND_API_KEY: 're_key',
      RESEND_URL: 'https://api.resend.com',
      EMAIL_FROM: 'Firefly <firefly@brayner.dev>',
      DAY_LIMIT: 35,
    });
  });

  it('coerces PORT to a number', () => {
    expect(loadEnv({ ...validEnv, PORT: '9000' }).PORT).toBe(9000);
  });

  it('rejects a short API_KEY and treats an empty one as absent', () => {
    expect(() => loadEnv({ ...validEnv, API_KEY: 'curta' })).toThrow(/API_KEY/);
    expect(loadEnv({ ...validEnv, API_KEY: '' }).API_KEY).toBeUndefined();
  });

  it('rejects an ENCRYPTION_KEY of the wrong size', () => {
    expect(() => loadEnv({ ...validEnv, ENCRYPTION_KEY: 'Y3VydGE=' })).toThrow(/ENCRYPTION_KEY/);
  });

  it('fails listing every invalid variable', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(
      /DATABASE_URL[\s\S]*PORT|PORT[\s\S]*DATABASE_URL/,
    );
  });
});
