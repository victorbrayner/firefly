import type { INestApplication } from '@nestjs/common';
import { WeekSchema } from 'contracts';
import * as request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { asMentor, createMentorApp } from './mentor-app';

// Requer Postgres com migrations aplicadas.
describe('Weekly availability (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let before: { weekday: number; ranges: unknown }[];

  const week = async () => {
    const { body } = await request(app.getHttpServer())
      .get('/availability')
      .set(asMentor)
      .expect(200);
    return WeekSchema.parse(body);
  };
  const put = (weekday: number | string, ranges: unknown) =>
    request(app.getHttpServer()).put(`/availability/${weekday}`).set(asMentor).send({ ranges });

  beforeAll(async () => {
    app = await createMentorApp();
    prisma = app.get(PrismaService);
    before = await prisma.availabilityDay.findMany();
  });
  beforeEach(() => prisma.availabilityDay.deleteMany());

  // Devolve ao banco local as faixas que já estavam lá.
  afterAll(async () => {
    await prisma.availabilityDay.deleteMany();
    await prisma.availabilityDay.createMany({
      data: before.map(({ weekday, ranges }) => ({ weekday, ranges: ranges as object[] })),
    });
    await app.close();
  });

  it('starts with an empty week and is only for the mentor', async () => {
    expect(await week()).toEqual([[], [], [], [], [], [], []]);
    await request(app.getHttpServer()).get('/availability').expect(401);
    await request(app.getHttpServer()).put('/availability/1').send({ ranges: [] }).expect(401);
  });

  it('replaces the ranges of one day, in order, without touching the others', async () => {
    const morning = { start: '09:00', end: '10:30' };
    const evening = { start: '19:00', end: '21:00' };
    await put(1, [evening, morning]).expect(204);
    await put(6, [morning]).expect(204);
    expect(await week()).toEqual([[], [morning, evening], [], [], [], [], [morning]]);

    await put(1, [evening]).expect(204);
    await put(6, []).expect(204);
    expect(await week()).toEqual([[], [evening], [], [], [], [], []]);
  });

  it('refuses invalid ranges and keeps what was saved', async () => {
    const saved = { start: '12:00', end: '14:00' };
    await put(2, [saved]).expect(204);
    await put(2, [{ start: '14:00', end: '12:00' }]).expect(400);
    await put(2, [saved, { start: '13:00', end: '15:00' }]).expect(400);
    await put(2, [{ start: '12:10', end: '14:00' }]).expect(400);
    await put(7, [saved]).expect(400);
    await put('segunda', [saved]).expect(400);
    expect((await week())[2]).toEqual([saved]);
  });
});
