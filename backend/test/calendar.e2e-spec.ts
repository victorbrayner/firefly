import { INestApplication } from '@nestjs/common';
import { BusyListSchema, CalendarEventSchema, CalendarStatusSchema } from 'contracts';
import * as request from 'supertest';
import { Calendar, CalendarUnavailable } from '../src/calendar/calendar';
import { asMentor, createMentorApp } from './mentor-app';

// O Google é coberto em src/calendar; aqui, as rotas e quem pode usá-las.
describe('Calendar check (e2e)', () => {
  let app: INestApplication;
  const calendar = {
    ping: jest.fn(),
    busy: jest.fn(),
    create: jest.fn(),
    move: jest.fn(),
    remove: jest.fn(),
  };
  const id = '7f1b2c3d-0000-4000-8000-0123456789ab';

  beforeAll(async () => {
    app = await createMentorApp((builder) => builder.overrideProvider(Calendar).useValue(calendar));
  });

  afterAll(() => app.close());

  it.each([
    ['get', '/calendar/status'],
    ['get', '/calendar/busy'],
    ['post', '/calendar/test'],
    ['patch', `/calendar/test/${id}`],
    ['delete', `/calendar/test/${id}`],
  ] as const)('%s %s needs the mentor', async (method, path) => {
    await request(app.getHttpServer())
      [method](path)
      .set({ authorization: 'Bearer invented' })
      .expect(401);
  });

  it('lists busy periods without telling what they are', async () => {
    const start = new Date('2027-01-05T22:00:00.000Z');
    calendar.busy.mockResolvedValue([{ start, end: start }]);
    const { body } = await request(app.getHttpServer())
      .get('/calendar/busy')
      .set(asMentor)
      .expect(200);
    expect(BusyListSchema.parse(body)).toEqual([
      { start: start.toISOString(), end: start.toISOString() },
    ]);
  });

  it('creates, moves and removes the test meeting', async () => {
    const http = app.getHttpServer();
    calendar.create.mockResolvedValue({ meetLink: null });
    const { body } = await request(http).post('/calendar/test').set(asMentor).expect(201);
    const event = CalendarEventSchema.parse(body);
    expect(Date.parse(event.end) - Date.parse(event.start)).toBe(30 * 60_000);

    const path = `/calendar/test/${event.id}`;
    const move = () => request(http).patch(path).set(asMentor).send({ start: event.end });
    calendar.move.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await move().expect(204);
    await move().expect(404);
    await request(http).delete(path).set(asMentor).expect(204);
    expect(calendar.remove).toHaveBeenCalledWith(event.id);
  });

  it('says whether Google can be used', async () => {
    const status = async () => {
      const http = request(app.getHttpServer());
      const { body } = await http.get('/calendar/status').set(asMentor).expect(200);
      return CalendarStatusSchema.parse(body).google;
    };
    calendar.ping.mockResolvedValueOnce(undefined);
    expect(await status()).toBe('ok');
    for (const reason of ['disconnected', 'failed'] as const) {
      calendar.ping.mockRejectedValueOnce(new CalendarUnavailable(reason));
      expect(await status()).toBe(reason);
    }
  });

  it('tells a lost authorization from a passing failure', async () => {
    calendar.busy.mockRejectedValue(new CalendarUnavailable('disconnected'));
    const { body } = await request(app.getHttpServer())
      .get('/calendar/busy')
      .set(asMentor)
      .expect(503);
    expect(body).toMatchObject({ reason: 'disconnected' });
  });
});
