import type { INestApplication } from '@nestjs/common';
import { ReleasedMonthsSchema } from 'contracts';
import * as request from 'supertest';
import { addMonths, monthInBrasilia } from '../src/common/brasilia';
import { PrismaService } from '../src/prisma/prisma.service';
import { asMentor, createMentorApp } from './mentor-app';

// Requer Postgres com migrations aplicadas.
describe('Released months (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let before: { month: string; releasedAt: Date }[];

  const inMonths = (count: number) => addMonths(monthInBrasilia(new Date()), count);
  const post = (month: string) =>
    request(app.getHttpServer()).post('/releases').set(asMentor).send({ month });
  const release = async (count: number) =>
    ReleasedMonthsSchema.parse((await post(inMonths(count)).expect(200)).body);
  const list = async () => {
    const { body } = await request(app.getHttpServer()).get('/releases').set(asMentor).expect(200);
    return ReleasedMonthsSchema.parse(body);
  };

  beforeAll(async () => {
    app = await createMentorApp();
    prisma = app.get(PrismaService);
    before = await prisma.releasedMonth.findMany();
  });
  beforeEach(() => prisma.releasedMonth.deleteMany());

  // Devolve ao banco local os meses que já estavam liberados.
  afterAll(async () => {
    await prisma.releasedMonth.deleteMany();
    await prisma.releasedMonth.createMany({ data: before });
    await app.close();
  });

  it('is only for the mentor', async () => {
    await request(app.getHttpServer()).get('/releases').expect(401);
    await request(app.getHttpServer())
      .post('/releases')
      .send({ month: inMonths(0) })
      .expect(401);
  });

  it('starts closed and opens only the chosen month, once', async () => {
    expect(await list()).toEqual([]);
    expect(await release(1)).toEqual([inMonths(1)]);
    expect(await release(1)).toEqual([inMonths(1)]);
    expect(await release(0)).toEqual([inMonths(0), inMonths(1)]);
  });

  it('refuses months that are over or too far', async () => {
    await release(2);
    await post(inMonths(-1)).expect(400);
    await post(inMonths(3)).expect(400);
    await post('2027-13').expect(400);
    expect(await list()).toEqual([inMonths(2)]);
  });

  it('forgets months that are over', async () => {
    await prisma.releasedMonth.create({ data: { month: inMonths(-1) } });
    expect(await list()).toEqual([]);
  });
});
