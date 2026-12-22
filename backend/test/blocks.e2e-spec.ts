import type { INestApplication } from '@nestjs/common';
import { BLOCK_MAX_DAYS_AHEAD, BlockListSchema } from 'contracts';
import * as request from 'supertest';
import { addDays, dayInBrasilia } from '../src/common/brasilia';
import { PrismaService } from '../src/prisma/prisma.service';
import { asMentor, createMentorApp } from './mentor-app';

// Requer Postgres com migrations aplicadas.
describe('Blocked days (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let before: { day: Date }[];

  const inDays = (count: number) => addDays(dayInBrasilia(new Date()), count);
  const period = (first: number, last = first) => ({ first: inDays(first), last: inDays(last) });
  const post = (block: object) =>
    request(app.getHttpServer()).post('/blocks').set(asMentor).send(block);
  const block = async (first: number, last?: number) =>
    BlockListSchema.parse((await post(period(first, last)).expect(200)).body);
  const unblock = async (first: number, last = first) => {
    const { body } = await request(app.getHttpServer())
      .delete(`/blocks/${inDays(first)}/${inDays(last)}`)
      .set(asMentor)
      .expect(200);
    return BlockListSchema.parse(body);
  };

  beforeAll(async () => {
    app = await createMentorApp();
    prisma = app.get(PrismaService);
    before = await prisma.blockedDay.findMany();
  });
  beforeEach(() => prisma.blockedDay.deleteMany());

  // Devolve ao banco local os bloqueios que já estavam lá.
  afterAll(async () => {
    await prisma.blockedDay.deleteMany();
    await prisma.blockedDay.createMany({ data: before });
    await app.close();
  });

  it('is only for the mentor', async () => {
    const http = app.getHttpServer();
    await request(http).get('/blocks').expect(401);
    await request(http).post('/blocks').send(period(1)).expect(401);
    await request(http)
      .delete(`/blocks/${inDays(1)}/${inDays(1)}`)
      .expect(401);
  });

  it('joins periods that overlap or touch, and keeps the others apart', async () => {
    expect(await block(5, 7)).toEqual([period(5, 7)]);
    expect(await block(1)).toEqual([period(1), period(5, 7)]);
    expect(await block(7, 9)).toEqual([period(1), period(5, 9)]);
    expect(await block(10)).toEqual([period(1), period(5, 10)]);
    expect(await block(2, 4)).toEqual([period(1, 10)]);
  });

  it('opens again exactly the days that were released', async () => {
    await block(1, 5);
    await block(8);
    expect(await unblock(1, 5)).toEqual([period(8)]);
    expect(await unblock(1, 5)).toEqual([period(8)]);
  });

  it('accepts from today up to one year ahead', async () => {
    await block(0);
    expect(await block(BLOCK_MAX_DAYS_AHEAD)).toHaveLength(2);
    await post(period(-1, 1)).expect(400);
    await post(period(1, BLOCK_MAX_DAYS_AHEAD + 1)).expect(400);
    await post(period(3, 2)).expect(400);
    await post({ first: '2027-02-30', last: '2027-02-30' }).expect(400);
  });

  it('forgets days that are over', async () => {
    await prisma.blockedDay.createMany({
      data: [-1, 0, 1].map((count) => ({ day: new Date(inDays(count)) })),
    });
    const { body } = await request(app.getHttpServer()).get('/blocks').set(asMentor).expect(200);
    expect(body).toEqual([period(0, 1)]);
  });
});
