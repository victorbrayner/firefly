import { loadEnv } from './env';

describe('loadEnv', () => {
  const validEnv = { DATABASE_URL: 'postgresql://postgres:dev@localhost:5432/postgres' };

  it('applies defaults for optional variables', () => {
    expect(loadEnv(validEnv)).toEqual({
      NODE_ENV: 'development',
      PORT: 8000,
      DATABASE_URL: validEnv.DATABASE_URL,
      CORS_ORIGIN: 'http://localhost:3000',
    });
  });

  it('coerces PORT to a number', () => {
    expect(loadEnv({ ...validEnv, PORT: '9000' }).PORT).toBe(9000);
  });

  it('fails listing every invalid variable', () => {
    expect(() => loadEnv({ PORT: 'abc' })).toThrow(
      /DATABASE_URL[\s\S]*PORT|PORT[\s\S]*DATABASE_URL/,
    );
  });
});
