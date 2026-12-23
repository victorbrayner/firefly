import type { INestApplication } from '@nestjs/common';
import { OpeningsSchema } from 'contracts';
import * as request from 'supertest';
import { Calendar, CalendarUnavailable } from '../src/calendar/calendar';
import { addMonths, instantInBrasilia, monthInBrasilia } from '../src/common/brasilia';
import { PrismaService } from '../src/prisma/prisma.service';
import { createMentorApp } from './mentor-app';

// Requer Postgres com migrations aplicadas. As contas dos horários estão em
// src/openings/open-starts.spec.ts; aqui, a ligação com o banco e com o Google.
describe('Openings for students (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let restore: () => Promise<void>;
  const busy = jest.fn();
  const month = addMonths(monthInBrasilia(new Date()), 1);
  const at = (day: string, clock: string) => instantInBrasilia(`${month}-${day}`, clock);

  const list = async () => {
    const { body } = await request(app.getHttpServer()).get('/openings').expect(200);
    return OpeningsSchema.parse(body);
  };
  const clean = async () => {
    await prisma.meeting.deleteMany();
    await prisma.availabilityDay.deleteMany();
    await prisma.blockedDay.deleteMany();
    await prisma.releasedMonth.deleteMany();
  };

  beforeAll(async () => {
    app = await createMentorApp((builder) => builder.overrideProvider(Calendar).useValue({ busy }));
    prisma = app.get(PrismaService);
    const [meetings, days, blocks, months] = await Promise.all([
      prisma.meeting.findMany(),
      prisma.availabilityDay.findMany(),
      prisma.blockedDay.findMany(),
      prisma.releasedMonth.findMany(),
    ]);
    // Devolve ao banco local o que já estava lá.
    restore = async () => {
      await prisma.meeting.createMany({
        data: meetings.map((row) => ({ ...row, answers: row.answers as object })),
      });
      await prisma.availabilityDay.createMany({
        data: days.map(({ weekday, ranges }) => ({ weekday, ranges: ranges as object[] })),
      });
      await prisma.blockedDay.createMany({ data: blocks });
      await prisma.releasedMonth.createMany({ data: months });
    };
  });
  beforeEach(async () => {
    await clean();
    busy.mockReset().mockResolvedValue([]);
    await prisma.releasedMonth.create({ data: { month } });
    await prisma.availabilityDay.createMany({
      data: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        ranges: [{ start: '09:00', end: '10:00' }],
      })),
    });
  });
  afterAll(async () => {
    await clean();
    await restore();
    await app.close();
  });

  it('lists the free starts of released months, without a login', async () => {
    const { months, starts } = await list();
    expect(months).toEqual([month]);
    expect(starts).toContain(at('10', '09:00').toISOString());
    expect(starts).toContain(at('10', '09:30').toISOString());
    expect(starts.every((start) => monthInBrasilia(new Date(start)) === month)).toBe(true);
  });

  it('leaves out blocked days and commitments, without telling why', async () => {
    await prisma.blockedDay.create({ data: { day: new Date(`${month}-10`) } });
    busy.mockResolvedValue([{ start: at('11', '09:00'), end: at('11', '09:30') }]);
    const { starts, ...rest } = await list();
    expect(starts.filter((start) => start.startsWith(`${month}-10`))).toEqual([]);
    expect(starts.filter((start) => start.startsWith(`${month}-11`))).toEqual([
      at('11', '09:30').toISOString(),
    ]);
    expect(Object.keys(rest)).toEqual(['months']);
  });

  it('keeps showing the schedule when Google fails or takes too long', async () => {
    busy.mockRejectedValueOnce(new CalendarUnavailable('failed'));
    const { starts } = await list();
    expect(starts.length).toBeGreaterThan(50);

    busy.mockReturnValueOnce(new Promise(() => {}));
    expect((await list()).starts).toEqual(starts);
  }, 10_000);

  it('has nothing to offer before a month is released, and spares Google', async () => {
    await prisma.releasedMonth.deleteMany();
    expect(await list()).toEqual({ months: [], starts: [] });
    expect(busy).not.toHaveBeenCalled();
  });
});
