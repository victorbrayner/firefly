import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { BusyListSchema, CalendarEventSchema, type MentorSession } from 'contracts';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AuthService } from '../src/auth/auth.service';
import { Calendar, CalendarUnavailable } from '../src/calendar/calendar';

// O Google é coberto em src/calendar; aqui, as rotas e quem pode usá-las.
describe('Calendar check (e2e)', () => {
  let app: INestApplication;
  const calendar = { busy: jest.fn(), create: jest.fn(), move: jest.fn(), remove: jest.fn() };
  const session: MentorSession = {
    email: 'api-test@example.com',
    expiresAt: '2030-01-01T00:00:00.000Z',
  };
  const id = '7f1b2c3d-0000-4000-8000-0123456789ab';
  const as = (token: string) => ({ authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Calendar)
      .useValue(calendar)
      .compile();
    app = moduleRef.createNestApplication();
    await app.init();
    jest
      .spyOn(app.get(AuthService), 'findSession')
      .mockImplementation(async (token) => (token === 'valid' ? session : null));
  });

  afterAll(() => app.close());

  it.each([
    ['get', '/calendar/busy'],
    ['post', '/calendar/test'],
    ['patch', `/calendar/test/${id}`],
    ['delete', `/calendar/test/${id}`],
  ] as const)('%s %s needs the mentor', async (method, path) => {
    await request(app.getHttpServer())[method](path).set(as('invented')).expect(401);
  });

  it('lists busy periods without telling what they are', async () => {
    const start = new Date('2027-01-05T22:00:00.000Z');
    calendar.busy.mockResolvedValue([{ start, end: start }]);
    const { body } = await request(app.getHttpServer())
      .get('/calendar/busy')
      .set(as('valid'))
      .expect(200);
    expect(BusyListSchema.parse(body)).toEqual([
      { start: start.toISOString(), end: start.toISOString() },
    ]);
  });

  it('creates, moves and removes the test meeting', async () => {
    const http = app.getHttpServer();
    calendar.create.mockResolvedValue({ meetLink: null });
    const { body } = await request(http).post('/calendar/test').set(as('valid')).expect(201);
    const event = CalendarEventSchema.parse(body);
    expect(Date.parse(event.end) - Date.parse(event.start)).toBe(30 * 60_000);

    const path = `/calendar/test/${event.id}`;
    const move = () => request(http).patch(path).set(as('valid')).send({ start: event.end });
    calendar.move.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await move().expect(204);
    await move().expect(404);
    await request(http).delete(path).set(as('valid')).expect(204);
    expect(calendar.remove).toHaveBeenCalledWith(event.id);
  });

  it('tells a lost authorization from a passing failure', async () => {
    calendar.busy.mockRejectedValue(new CalendarUnavailable('disconnected'));
    const { body } = await request(app.getHttpServer())
      .get('/calendar/busy')
      .set(as('valid'))
      .expect(503);
    expect(body).toMatchObject({ reason: 'disconnected' });
  });
});
