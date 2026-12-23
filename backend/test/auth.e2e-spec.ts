import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { LoginResultSchema, LoginStartSchema, MentorSessionSchema } from 'contracts';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { CALENDAR_SCOPE, DRIVE_SCOPE } from '../src/auth/google-login';
import { open } from '../src/auth/secret-box';
import { ENV, type Env } from '../src/config/env';
import { PrismaService } from '../src/prisma/prisma.service';

// Requer Postgres com migrations aplicadas. O Google é simulado no fetch.
describe('Mentor login (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const mentor = 'api-test@example.com';
  const day = 86_400_000;

  const everything = `${CALENDAR_SCOPE} ${DRIVE_SCOPE}`;

  const googleAnswers = (email: string, scope = everything, refresh_token?: string) => {
    const claims = {
      iss: 'https://accounts.google.com',
      aud: 'test-client',
      exp: Date.now() / 1000 + 60,
      nonce: 'nonce',
      email,
      email_verified: true,
    };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    jest
      .spyOn(global, 'fetch')
      .mockResolvedValue(Response.json({ id_token: `h.${payload}.s`, scope, refresh_token }));
  };
  const finish = async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/google/finish')
      .send({ code: 'code', nonce: 'nonce' })
      .expect(200);
    return LoginResultSchema.parse(response.body);
  };
  const signIn = async () => {
    googleAnswers(mentor, everything, 'google-refresh');
    const result = await finish();
    if (result.status !== 'ok') throw new Error('login refused');
    return result;
  };
  const session = (token: string) =>
    request(app.getHttpServer()).get('/auth/session').set('authorization', `Bearer ${token}`);
  const prompt = async () => {
    const response = await request(app.getHttpServer()).post('/auth/google/start').expect(200);
    return new URL(LoginStartSchema.parse(response.body).url).searchParams.get('prompt');
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  // Só os dados da conta de teste: o banco local pode ter uma sessão de verdade.
  const clean = async () => {
    await prisma.mentorSession.deleteMany({ where: { email: mentor } });
    await prisma.googleAccount.deleteMany({ where: { email: mentor } });
  };
  beforeEach(clean);

  afterAll(async () => {
    await clean();
    await app.close();
  });

  it('signs the mentor in, keeping only protected secrets in the database', async () => {
    const { token, expiresAt } = await signIn();
    expect(Date.parse(expiresAt)).toBeGreaterThan(Date.now() + 29 * day);

    const response = await session(token).expect(200);
    expect(MentorSessionSchema.parse(response.body)).toEqual({ email: mentor, expiresAt });

    const account = await prisma.googleAccount.findUniqueOrThrow({ where: { email: mentor } });
    expect(account.refreshToken).not.toContain('google-refresh');
    expect(open(account.refreshToken, app.get<Env>(ENV).ENCRYPTION_KEY, mentor)).toBe(
      'google-refresh',
    );
    expect(await prisma.mentorSession.count({ where: { tokenHash: token } })).toBe(0);
  });

  it('refuses any other account and stores nothing', async () => {
    googleAnswers('other@example.com', CALENDAR_SCOPE, 'other-refresh');
    expect(await finish()).toEqual({ status: 'refused', reason: 'wrongAccount' });
    expect(await prisma.googleAccount.count({ where: { email: 'other@example.com' } })).toBe(0);
    expect(await prisma.mentorSession.count({ where: { email: 'other@example.com' } })).toBe(0);
  });

  it('asks for consent only while there is no authorization stored', async () => {
    expect(await prompt()).toBe('consent');
    await signIn();
    expect(await prompt()).toBe('select_account');

    googleAnswers(mentor, 'openid email');
    expect(await finish()).toEqual({ status: 'refused', reason: 'missingCalendar' });
    expect(await prompt()).toBe('consent');
  });

  it('lets the mentor in without Google Drive, and asks for it at the next login', async () => {
    googleAnswers(mentor, CALENDAR_SCOPE, 'google-refresh');
    expect((await finish()).status).toBe('ok');
    expect(await prompt()).toBe('consent');
    await signIn();
    expect(await prompt()).toBe('select_account');
  });

  it('keeps the stored authorization when Google does not send a new one', async () => {
    await signIn();
    googleAnswers(mentor);
    expect((await finish()).status).toBe('ok');
    expect(await prisma.googleAccount.count({ where: { email: mentor } })).toBe(1);
  });

  it('refuses mentor routes without a valid session', async () => {
    await request(app.getHttpServer()).get('/auth/session').expect(401);
    await request(app.getHttpServer()).delete('/auth/session').expect(401);
    await session('invented').expect(401);

    const { token } = await signIn();
    await prisma.mentorSession.updateMany({
      where: { email: mentor },
      data: { expiresAt: new Date(Date.now() - 1) },
    });
    await session(token).expect(401);
  });

  it('ends only the session that signed out', async () => {
    const [first, second] = [await signIn(), await signIn()];
    await request(app.getHttpServer())
      .delete('/auth/session')
      .set('authorization', `Bearer ${first.token}`)
      .expect(204);
    await session(first.token).expect(401);
    await session(second.token).expect(200);
  });
});
