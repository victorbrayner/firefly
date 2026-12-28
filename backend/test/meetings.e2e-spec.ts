import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import {
  AgendaSchema,
  AttendanceListSchema,
  EraseResultSchema,
  FoundStudentSchema,
  BookRefusalSchema,
  ChangeRefusalSchema,
  MeetingSchema,
  OpeningsSchema,
} from 'contracts';
import * as request from 'supertest';
import { BackupsService } from '../src/backups/backups.service';
import { Calendar, CalendarUnavailable } from '../src/calendar/calendar';
import {
  addDays,
  addMonths,
  dayInBrasilia,
  instantInBrasilia,
  monthInBrasilia,
} from '../src/common/brasilia';
import { Mailer } from '../src/emails/mailer';
import { PrismaService } from '../src/prisma/prisma.service';
import { asMentor, createMentorApp } from './mentor-app';

// Requer Postgres com migrations aplicadas.
describe('Booking a session (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let restore: () => Promise<void>;
  const busy = jest.fn();
  const create = jest.fn();
  const send = jest.fn();
  const move = jest.fn();
  const remove = jest.fn();
  const locate = jest.fn();
  const ping = jest.fn();
  const meetLink = 'https://meet.google.com/abc-defg-hij';
  const month = addMonths(monthInBrasilia(new Date()), 1);
  const at = (clock: string) => instantInBrasilia(`${month}-10`, clock).toISOString();

  const fresh = { emailed: true, moved: false, canceled: false };

  const session = (change: object = {}) => ({
    id: randomUUID() as string,
    start: at('09:00'),
    name: ' Ana Souza ',
    email: 'Ana@Example.com',
    answers: { stage: 'Júnior', firstTime: true, source: 'LinkedIn' },
    ...change,
  });
  const post = (body: object, ip = '203.0.113.1') =>
    request(app.getHttpServer()).post('/meetings').set('x-student-ip', ip).send(body);
  const reasonFor = async (body: object, status = 409, ip?: string) =>
    BookRefusalSchema.parse((await post(body, ip).expect(status)).body);
  /* Uma mentoria de alguns dias atrás, ao meio-dia. */
  const past = (days: number, attendance: 'attended' | 'noshow' | null = null) => {
    const day = addDays(dayInBrasilia(new Date()), -days);
    const [start, end] = ['12:00', '12:30'].map((clock) => instantInBrasilia(day, clock));
    const person = { name: 'Ana', email: 'ana@example.com', answers: {} };
    return prisma.meeting.create({ data: { id: randomUUID(), start, end, attendance, ...person } });
  };
  const get = (id: string) => request(app.getHttpServer()).get(`/meetings/${id}`);
  const clean = async () => {
    await prisma.meeting.deleteMany();
    await prisma.bookingAttempt.deleteMany();
    await prisma.availabilityDay.deleteMany();
    await prisma.blockedDay.deleteMany();
    await prisma.releasedMonth.deleteMany();
  };

  beforeAll(async () => {
    app = await createMentorApp((builder) =>
      builder
        .overrideProvider(Calendar)
        .useValue({ ping, busy, create, move, remove, locate })
        .overrideProvider(Mailer)
        .useValue({ send })
        .overrideProvider(BackupsService)
        .useValue({ run: jest.fn() }),
    );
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
    create.mockReset().mockResolvedValue({ meetLink });
    send.mockReset().mockResolvedValue(undefined);
    move.mockReset().mockResolvedValue(true);
    remove.mockReset().mockResolvedValue(undefined);
    ping.mockReset().mockResolvedValue(undefined);
    locate.mockReset().mockResolvedValue(new Map());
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

  it('saves the meeting, creates the event and takes the time off the schedule', async () => {
    const body = session();
    const booked = MeetingSchema.parse((await post(body).expect(201)).body);
    const expected = { id: body.id, start: at('09:00'), end: at('09:30'), meetLink, ...fresh };
    expect(booked).toEqual(expected);
    expect(await prisma.meeting.findUnique({ where: { id: body.id } })).toMatchObject({
      name: 'Ana Souza',
      email: 'ana@example.com',
      answers: body.answers,
      meetLink,
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({ id: body.id, title: 'Carreira em TI: Ana Souza e Victor Brayner' }),
    );
    // Só o que a página do aluno mostra: nem nome, nem e-mail, nem respostas.
    expect((await get(body.id).expect(200)).body).toEqual(booked);

    const openings = await request(app.getHttpServer()).get('/openings').expect(200);
    const { starts } = OpeningsSchema.parse(openings.body);
    expect(starts).not.toContain(at('09:00'));
    expect(starts).toContain(at('09:30'));
  });

  it('accepts only one of several simultaneous requests for the same time', async () => {
    const answers = await Promise.all(
      [1, 2, 3, 4, 5].map((n) => post(session({ email: `a${n}@example.com` }))),
    );
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409, 409]);
    expect(await prisma.meeting.count()).toBe(1);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('accepts only one of several simultaneous requests from the same student', async () => {
    const days = ['10', '11', '12', '13'].map((day) =>
      instantInBrasilia(`${month}-${day}`, '09:00'),
    );
    const answers = await Promise.all(days.map((start) => post(session({ start }))));
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409, 409, 409]);
    expect(await prisma.meeting.count()).toBe(1);
  });

  it('allows one free session at a time, telling nothing about the one booked', async () => {
    await post(session()).expect(201);
    const { body } = await post(session({ start: at('09:30'), email: ' ANA@example.com' })).expect(
      409,
    );
    expect(body).toEqual({ reason: 'alreadyBooked' });
    await post(session({ start: at('09:30'), email: 'bruno@example.com' })).expect(201);
  });

  it('says when the student can book again', async () => {
    const thisMonth = monthInBrasilia(new Date());
    await prisma.releasedMonth.create({ data: { month: thisMonth } });
    const openings = await request(app.getHttpServer()).get('/openings').expect(200);
    const { starts } = OpeningsSchema.parse(openings.body);
    const from = addDays(dayInBrasilia(new Date()), 14);
    const firstFrom = starts.find((start) => dayInBrasilia(new Date(start)) >= from);

    await past(1, 'attended');
    expect(await reasonFor(session({ start: starts[0] }))).toEqual({ reason: 'tooSoon', from });
    await post(session({ start: firstFrom })).expect(201);
  });

  it('pauses the student after two missed sessions', async () => {
    await past(60, 'noshow');
    await past(40, 'noshow');
    expect(await reasonFor(session())).toEqual({ reason: 'paused' });
  });

  it('limits the attempts of one connection, without keeping its address', async () => {
    const closed = () => session({ start: at('15:00') });
    for (let i = 0; i < 10; i++) expect(await reasonFor(closed())).toEqual({ reason: 'taken' });
    expect(await reasonFor(session(), 429)).toEqual({ reason: 'tooManyAttempts' });
    expect(create).not.toHaveBeenCalled();
    await post(session(), '198.51.100.9').expect(201);
    expect(JSON.stringify(await prisma.bookingAttempt.findMany())).not.toContain('203.0.113.1');

    // Uma hora depois, a conexão volta a poder agendar, e o registro some.
    const old = new Date(Date.now() - 3_601_000);
    await prisma.bookingAttempt.updateMany({ data: { createdAt: old } });
    expect(await reasonFor(closed())).toEqual({ reason: 'taken' });
    expect(await prisma.bookingAttempt.count()).toBe(1);
  });

  it('stops who keeps booking and canceling, without blocking other people', async () => {
    const cycle = async () => {
      const body = session();
      await post(body).expect(201);
      await request(app.getHttpServer()).delete(`/meetings/${body.id}`).expect(200);
    };
    for (let i = 0; i < 3; i++) await cycle();
    send.mockClear();
    expect(await reasonFor(session(), 429)).toEqual({ reason: 'dayLimit' });
    expect(send).not.toHaveBeenCalled();
    await post(session({ email: 'bruno@example.com' })).expect(201);
    // No dia seguinte, volta a poder.
    await prisma.meeting.updateMany({
      where: { email: 'ana@example.com' },
      data: { canceledAt: new Date(Date.now() - 86_401_000) },
    });
    await post(session({ start: at('09:30') })).expect(201);
  });

  it('has a daily limit for the whole site, counting cancellations', async () => {
    const start = Date.UTC(2095, 0, 1);
    const rows = (count: number, from: number, canceledAt: Date | null) =>
      Array.from({ length: count }, (_, i) => ({
        id: randomUUID(),
        start: new Date(start + (from + i) * 3_600_000),
        end: new Date(start + (from + i) * 3_600_000 + 1),
        name: 'X',
        email: `x${from + i}@example.com`,
        answers: {},
        canceledAt,
      }));
    // 14 marcados e cancelados, mais 6 marcados: 34 dos 35.
    await prisma.meeting.createMany({ data: [...rows(14, 0, new Date()), ...rows(6, 20, null)] });
    await post(session()).expect(201);
    const late = session({ start: at('09:30'), email: 'bruno@example.com' });
    expect(await reasonFor(late, 429)).toEqual({ reason: 'dayLimit' });
  });

  it('refuses, in the database itself, meetings that overlap', async () => {
    await post(session()).expect(201);
    const row = { name: 'B', email: 'b@example.com', answers: {} };
    const save = (start: string, end: string) =>
      prisma.meeting.create({ data: { ...row, id: randomUUID(), start: at(start), end: at(end) } });
    await expect(save('09:15', '09:45')).rejects.toThrow();
    await expect(save('09:30', '10:00')).resolves.toBeDefined();
  });

  it('answers a repeated request with the same meeting', async () => {
    const body = session();
    const first = await post(body).expect(201);
    expect((await post(body).expect(201)).body).toEqual(first.body);
    // O id sozinho não basta para confundir uma pessoa com outra.
    await post({ ...body, email: 'bruno@example.com' }).expect(409);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('confirms even when Google fails, leaving the link for later', async () => {
    create.mockRejectedValue(new CalendarUnavailable('failed'));
    const body = session();
    expect((await post(body).expect(201)).body).toMatchObject({ id: body.id, meetLink: null });
    expect((await get(body.id).expect(200)).body).toMatchObject({ meetLink: null });
  });

  it('sends the link of the meeting to the student and the answers to the mentor', async () => {
    const body = session();
    await post(body).expect(201);
    const [[toStudent], [toMentor]] = send.mock.calls;
    expect(send).toHaveBeenCalledTimes(2);
    expect(toStudent).toMatchObject({ to: 'ana@example.com', attachment: expect.anything() });
    expect(toStudent.text).toContain(meetLink);
    expect(toStudent.text).toContain(`https://firefly.test/encontro/${body.id}`);
    expect(toMentor).toMatchObject({ to: 'api-test@example.com', replyTo: 'ana@example.com' });

    // Repetir o pedido não manda outra vez, e quem é recusado não gera e-mail.
    await post(body).expect(201);
    await post(session({ start: at('09:30') })).expect(409);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('keeps the meeting when the e-mail fails, and says so', async () => {
    send.mockRejectedValue(new Error('Resend: 429, daily_quota_exceeded'));
    const body = session();
    expect((await post(body).expect(201)).body).toMatchObject({ meetLink, emailed: false });
    expect((await get(body.id).expect(200)).body).toMatchObject({ emailed: false });
  });

  it('refuses times that are not open', async () => {
    await post(session({ start: at('15:00') })).expect(409);
    await post(session({ start: at('09:10') })).expect(409);
    busy.mockResolvedValue([{ start: new Date(at('09:00')), end: new Date(at('09:30')) }]);
    await post(session()).expect(409);
    expect(await prisma.meeting.count()).toBe(0);
  });

  it('refuses incomplete data, saying where', async () => {
    const { body } = await post(session({ name: ' ', email: 'ana' })).expect(400);
    expect(body.issues.map(({ path }: { path: string[] }) => path[0])).toEqual(['name', 'email']);
  });

  describe('changing', () => {
    const patch = (id: string, start: string, ip = '203.0.113.1') =>
      request(app.getHttpServer()).patch(`/meetings/${id}`).set('x-student-ip', ip).send({ start });
    const cancel = (id: string) => request(app.getHttpServer()).delete(`/meetings/${id}`);
    const refusalOf = ({ body }: { body: unknown }) => ChangeRefusalSchema.parse(body);
    const openStarts = async () => {
      const { body } = await request(app.getHttpServer()).get('/openings').expect(200);
      return OpeningsSchema.parse(body).starts;
    };
    const booked = async (change: object = {}) => {
      const body = session(change);
      await post(body).expect(201);
      send.mockClear();
      return body.id;
    };
    /* Encontro a tantas horas de agora, gravado direto no banco. */
    const inHours = async (hours: number) => {
      const start = new Date(Date.now() + hours * 3_600_000);
      const end = new Date(+start + 1_800_000);
      const { answers } = session();
      const person = { name: 'Ana', email: 'ana@example.com', answers };
      return prisma.meeting.create({ data: { id: randomUUID(), start, end, ...person } });
    };

    it('moves the meeting and its event, frees the old time and tells both', async () => {
      const id = await booked();
      const moved = MeetingSchema.parse((await patch(id, at('09:30')).expect(200)).body);
      const expected = { start: at('09:30'), end: at('10:00'), meetLink, ...fresh, moved: true };
      expect(moved).toEqual({ id, ...expected });
      expect((await get(id).expect(200)).body).toEqual(moved);
      const when = { start: new Date(at('09:30')), end: new Date(at('10:00')) };
      expect(move).toHaveBeenCalledWith(id, when);
      const starts = await openStarts();
      expect(starts).toContain(at('09:00'));
      expect(starts).not.toContain(at('09:30'));

      const [[toStudent], [toMentor]] = send.mock.calls;
      expect(toStudent.subject).toBe(`Novo horário: 10/${month.slice(5)} às 09:30`);
      expect(toStudent.attachment.content).toContain('SEQUENCE:1');
      expect(toMentor.text).toContain(`Antes: 10/${month.slice(5)} às 09:00`);

      // Repetir não avisa de novo.
      await patch(id, at('09:30')).expect(200);
      expect(send).toHaveBeenCalledTimes(2);
    });

    it('allows three moves, and then asks to talk to the mentor', async () => {
      const id = await booked();
      for (const clock of ['09:30', '09:00', '09:30']) await patch(id, at(clock)).expect(200);
      const refused = await patch(id, at('09:00')).expect(409);
      expect(refusalOf(refused)).toEqual({ reason: 'tooManyMoves' });
      expect((await get(id).expect(200)).body.start).toBe(at('09:30'));
    });

    it('keeps the current time when the new one is taken', async () => {
      const id = await booked();
      await post(session({ start: at('09:30'), email: 'b@example.com' })).expect(201);
      expect(refusalOf(await patch(id, at('09:30')).expect(409))).toEqual({ reason: 'taken' });
      expect((await get(id).expect(200)).body).toMatchObject({ start: at('09:00'), moved: false });
      expect(move).not.toHaveBeenCalled();
    });

    it('gives a time to only one of several students moving at once', async () => {
      await prisma.availabilityDay.updateMany({
        data: { ranges: [{ start: '09:00', end: '12:00' }] },
      });
      const clocks = ['09:00', '09:30', '10:00', '10:30'];
      const ids = await Promise.all(
        clocks.map((clock, i) => booked({ start: at(clock), email: `a${i}@example.com` })),
      );
      const answers = await Promise.all(ids.map((id) => patch(id, at('11:00'))));
      expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409, 409]);
      expect(await prisma.meeting.count()).toBe(4);
    });

    it('cancels the meeting and its event, frees the time and tells both', async () => {
      const id = await booked();
      const { body } = await cancel(id).expect(200);
      expect(body).toMatchObject({ id, canceled: true, emailed: true });
      expect(remove).toHaveBeenCalledWith(id);
      expect(await openStarts()).toContain(at('09:00'));
      expect(send.mock.calls.map(([email]) => email.subject)).toEqual([
        `Encontro cancelado: 10/${month.slice(5)} às 09:00`,
        `Cancelado: Ana Souza, 10/${month.slice(5)} às 09:00`,
      ]);

      await cancel(id).expect(200);
      expect(send).toHaveBeenCalledTimes(2);
      expect(refusalOf(await patch(id, at('09:30')).expect(409))).toEqual({ reason: 'canceled' });
      // Cancelar não gasta a mentoria: dá para marcar outra, até no mesmo horário.
      await post(session()).expect(201);
    });

    it('is closed in the last 24 hours', async () => {
      const { id } = await inHours(23.9);
      expect(refusalOf(await patch(id, at('09:00')).expect(409))).toEqual({ reason: 'tooLate' });
      expect(refusalOf(await cancel(id).expect(409))).toEqual({ reason: 'tooLate' });
      expect(send).not.toHaveBeenCalled();
      await prisma.meeting.deleteMany();
      await cancel((await inHours(24.1)).id).expect(200);
    });

    it('goes ahead without Google, and asks the mentor to fix the event', async () => {
      const id = await booked();
      move.mockRejectedValue(new CalendarUnavailable('failed'));
      remove.mockRejectedValue(new CalendarUnavailable('failed'));
      await patch(id, at('09:30')).expect(200);
      await cancel(id).expect(200);
      const mentorTexts = [send.mock.calls[1][0].text, send.mock.calls[3][0].text];
      for (const text of mentorTexts) expect(text).toContain('não pôde ser atualizado');
    });

    it('creates the event that was missing, with the room', async () => {
      create.mockRejectedValueOnce(new CalendarUnavailable('failed'));
      const id = await booked();
      move.mockResolvedValue(false);
      expect((await patch(id, at('09:30')).expect(200)).body).toMatchObject({ meetLink });
    });
  });

  describe("the mentor's agenda", () => {
    const agenda = async () => {
      const { body } = await request(app.getHttpServer()).get('/agenda').set(asMentor).expect(200);
      return AgendaSchema.parse(body);
    };
    const cancel = (id: string) =>
      request(app.getHttpServer()).delete(`/agenda/${id}`).set(asMentor);
    const save = async (minutes: number) => {
      const start = new Date(Date.now() + minutes * 60_000);
      const end = new Date(+start + 1_800_000);
      const data = { ...session(), start, end, meetLink };
      return (await prisma.meeting.create({ data })).id;
    };

    it('is only for the mentor', async () => {
      const id = await save(60);
      await request(app.getHttpServer()).get('/agenda').expect(401);
      await request(app.getHttpServer()).delete(`/agenda/${id}`).expect(401);
      expect((await get(id)).body.canceled).toBe(false);
    });

    it('lists what has not ended yet, in order, with the answers', async () => {
      const later = session({ start: at('09:30'), email: 'b@example.com' });
      await post(later).expect(201);
      const current = await save(-10);
      await save(-60);
      const { google, meetings } = await agenda();
      expect(google).toBe('ok');
      expect(meetings.map(({ id }) => id)).toEqual([current, later.id]);
      const person = { name: 'Ana Souza', email: 'b@example.com', answers: later.answers };
      expect(meetings[1]).toMatchObject({ ...person, meetLink, event: null });
    });

    it('warns about events moved or deleted in Google', async () => {
      const [kept, moved, missing] = [await save(100), await save(200), await save(300)];
      const elsewhere = { start: new Date(at('15:00')), end: new Date(at('15:30')) };
      const { start, end } = await prisma.meeting.findUniqueOrThrow({ where: { id: kept } });
      locate.mockResolvedValue(
        new Map([
          [kept, { start, end }],
          [moved, elsewhere],
          [missing, null],
        ]),
      );
      expect((await agenda()).meetings.map(({ event }) => event)).toEqual([
        null,
        { problem: 'moved', start: at('15:00') },
        { problem: 'missing' },
      ]);
      // Sem sala, o evento talvez nunca tenha existido: não foi apagado.
      await prisma.meeting.updateMany({ data: { meetLink: null } });
      expect((await agenda()).meetings[2].event).toBeNull();
    });

    it('opens without Google, saying why it was not checked', async () => {
      await save(60);
      locate.mockRejectedValue(new CalendarUnavailable('disconnected'));
      expect(await agenda()).toMatchObject({ google: 'disconnected', meetings: [{ event: null }] });
    });

    it('cancels at any time, frees the time and tells only the student', async () => {
      const id = await save(60);
      expect((await cancel(id).expect(200)).body).toEqual({ emailed: true, eventRemoved: true });
      expect(remove).toHaveBeenCalledWith(id);
      expect((await get(id)).body).toMatchObject({ canceled: true, emailed: true });
      expect((await agenda()).meetings).toEqual([]);
      expect(send).toHaveBeenCalledTimes(1);
      expect(send.mock.calls[0][0].text).toContain('precisei cancelar');

      await cancel(id).expect(200);
      expect(send).toHaveBeenCalledTimes(1);
    });

    it('says what is left to do by hand when Google or the e-mail fails', async () => {
      const id = await save(60);
      remove.mockRejectedValue(new CalendarUnavailable('failed'));
      send.mockRejectedValue(new Error('Resend: 500'));
      expect((await cancel(id).expect(200)).body).toEqual({ emailed: false, eventRemoved: false });
    });

    it('does not cancel what already happened', async () => {
      await cancel(await save(-60)).expect(409);
      await cancel(randomUUID()).expect(404);
    });
  });

  describe('attendance', () => {
    const api = (method: 'get' | 'put' | 'post', path = '') =>
      request(app.getHttpServer())[method](`/attendance${path}`).set(asMentor);
    const list = async () => AttendanceListSchema.parse((await api('get').expect(200)).body);
    const mark = (id: string, attendance: string | null) =>
      api('put', `/${id}`).send({ attendance });
    const release = (email: string) => api('post', '/releases').send({ email });

    it('is only for the mentor', async () => {
      const { id } = await past(1);
      const server = request(app.getHttpServer());
      await server.get('/attendance').expect(401);
      await server.put(`/attendance/${id}`).send({ attendance: 'noshow' }).expect(401);
      await server.post('/attendance/releases').send({ email: 'ana@example.com' }).expect(401);
      expect((await list()).meetings).toMatchObject([{ id, attendance: null }]);
    });

    it('lists what is left to mark and what was marked lately, newest first', async () => {
      await post(session({ email: 'b@example.com' })).expect(201);
      const [old, recent, canceled, marked] = [
        await past(40),
        await past(1),
        await past(2),
        await past(3),
      ];
      const canceledAt = new Date();
      await prisma.meeting.update({ where: { id: canceled.id }, data: { canceledAt } });
      await mark(marked.id, 'attended').expect(200);
      const shown = async () => (await list()).meetings.map(({ id }) => id);
      expect(await shown()).toEqual([recent.id, marked.id, old.id]);

      const attendanceAt = new Date(Date.now() - 8 * 86_400_000);
      await prisma.meeting.update({ where: { id: marked.id }, data: { attendanceAt } });
      expect(await shown()).toEqual([recent.id, old.id]);
    });

    it('pauses on the second missed session, and undoing lifts the pause', async () => {
      const [first, second] = [await past(60), await past(40)];
      expect((await mark(first.id, 'noshow').expect(200)).body).toEqual({ paused: false });
      expect((await list()).paused).toEqual([]);
      expect((await mark(second.id, 'noshow').expect(200)).body).toEqual({ paused: true });
      const missed = [first, second].map(({ start }) => start.toISOString());
      expect((await list()).paused).toEqual([{ email: 'ana@example.com', name: 'Ana', missed }]);
      expect(await reasonFor(session())).toEqual({ reason: 'paused' });

      expect((await mark(second.id, null).expect(200)).body).toEqual({ paused: false });
      const { meetings, paused } = await list();
      expect(paused).toEqual([]);
      expect(meetings.find(({ id }) => id === second.id)).toMatchObject({ attendance: null });
      await post(session()).expect(201);
    });

    it('releases the student, who is paused again only after two more', async () => {
      const [first, second, third] = [await past(60), await past(40), await past(20)];
      for (const { id } of [first, second]) await mark(id, 'noshow').expect(200);
      await release('bruno@example.com').expect(204);
      expect((await list()).paused).toHaveLength(1);

      await release(' Ana@example.com').expect(204);
      expect((await list()).paused).toEqual([]);
      expect((await mark(third.id, 'noshow').expect(200)).body).toEqual({ paused: false });
      await post(session()).expect(201);
      // Desfeita e marcada de novo, a falta volta a contar.
      await mark(first.id, null).expect(200);
      expect((await mark(first.id, 'noshow').expect(200)).body).toEqual({ paused: true });
    });

    it('refuses what has not ended, was canceled or does not exist', async () => {
      const { body } = await post(session()).expect(201);
      await mark(body.id, 'attended').expect(409);
      const { id } = await past(1);
      await prisma.meeting.update({ where: { id }, data: { canceledAt: new Date() } });
      await mark(id, 'noshow').expect(409);
      await mark(randomUUID(), 'attended').expect(404);
      await mark(id, 'late').expect(400);
    });
  });

  describe('erasing a student', () => {
    const ask = (action: string, email = 'ana@example.com') =>
      request(app.getHttpServer()).post(`/students/${action}`).set(asMentor).send({ email });
    const find = async (email?: string) =>
      FoundStudentSchema.parse((await ask('search', email).expect(200)).body).student;
    const erase = async (email?: string) =>
      EraseResultSchema.parse((await ask('erase', email).expect(200)).body);
    const answers = { stage: 'Júnior', firstTime: true, source: 'YouTube', motivation: 'Segredo' };
    /* Uma mentoria passada com tudo preenchido. */
    const done = async (days: number, attendance: 'attended' | 'noshow' | null) => {
      const { id } = await past(days, attendance);
      return prisma.meeting.update({ where: { id }, data: { answers, meetLink } });
    };

    it('needs the mentor and a real e-mail', async () => {
      for (const action of ['search', 'erase']) {
        const http = request(app.getHttpServer());
        await http.post(`/students/${action}`).send({ email: 'ana@example.com' }).expect(401);
        await ask(action, 'ana').expect(400);
      }
      expect(await find()).toBeNull();
      await ask('erase').expect(404);
    });

    it('keeps only the numbers and removes the events, however old', async () => {
      const rows = [await done(40, 'noshow'), await done(20, 'noshow'), await done(2, null)];
      const other = await prisma.meeting.create({
        data: {
          ...(await done(60, 'attended')),
          id: randomUUID(),
          start: new Date(0),
          end: new Date(1),
          email: 'bia@example.com',
          answers,
        },
      });
      expect(await find(' ANA@example.com')).toEqual({ name: 'Ana', meetings: 4, upcoming: null });
      expect(await erase()).toEqual({ emailed: null, eventsRemoved: true });

      expect(await find()).toBeNull();
      expect(send).not.toHaveBeenCalled();
      expect(remove.mock.calls.flat()).toEqual(expect.arrayContaining(rows.map(({ id }) => id)));
      const left = await prisma.meeting.findMany({ where: { id: { not: other.id } } });
      expect(left).toHaveLength(4);
      const text = JSON.stringify(left);
      for (const trace of [
        'Ana',
        'ana@',
        'Segredo',
        'Júnior',
        meetLink,
        ...rows.map(({ id }) => id),
      ])
        expect(text).not.toContain(trace);
      for (const row of left) expect(row.answers).toEqual({ source: 'YouTube' });
      expect(left.filter(({ attendance }) => attendance === 'noshow')).toHaveLength(2);
      // Outra pessoa não é tocada.
      expect(await prisma.meeting.findUnique({ where: { id: other.id } })).toEqual(other);
      // As faltas sem nome não viram uma pessoa em pausa nem uma presença para marcar.
      const { body } = await request(app.getHttpServer())
        .get('/attendance')
        .set(asMentor)
        .expect(200);
      expect(body).toEqual({ meetings: [], paused: [] });
    });

    it('cancels the upcoming meeting, telling the student first', async () => {
      const body = session();
      await post(body).expect(201);
      send.mockClear();
      expect(await find()).toEqual({ name: 'Ana Souza', meetings: 1, upcoming: at('09:00') });
      expect(await erase()).toEqual({ emailed: true, eventsRemoved: true });
      expect(send).toHaveBeenCalledTimes(1);
      expect(send.mock.calls[0][0]).toMatchObject({ to: 'ana@example.com' });
      await get(body.id).expect(404);
      // O horário volta para a agenda, e a pessoa pode agendar de novo.
      await post(session()).expect(201);
    });

    it('erases even with Google and e-mail down, and removes the events later', async () => {
      const old = await done(20, 'attended');
      const body = session({ start: at('09:30') });
      await post(body).expect(201);
      remove.mockRejectedValue(new CalendarUnavailable('failed'));
      send.mockRejectedValue(new Error('Resend: 500'));
      expect(await erase()).toEqual({ emailed: false, eventsRemoved: false });
      expect(await find()).toBeNull();
      await get(body.id).expect(404);
      await get(old.id).expect(404);

      send.mockReset();
      remove.mockReset().mockResolvedValue(undefined);
      await prisma.$executeRaw`UPDATE meetings SET updated_at = now() - interval '3 minutes'`;
      await request(app.getHttpServer()).post('/tasks/run').expect(204);
      expect(remove.mock.calls.flat().sort()).toEqual([old.id, body.id].sort());
      const left = await prisma.meeting.findMany();
      expect(left.map(({ eventPending }) => eventPending)).toEqual([false, false]);
      expect(left.map(({ id }) => id)).not.toContain(old.id);
      expect(create).toHaveBeenCalledTimes(1);
      expect(send).not.toHaveBeenCalled();
    });
  });

  describe('trying again', () => {
    const run = () => request(app.getHttpServer()).post('/tasks/run').expect(204);
    /* Faz de conta que a última mudança foi há mais de dois minutos. */
    const settle = () =>
      prisma.$executeRaw`UPDATE meetings SET updated_at = now() - interval '3 minutes'`;
    const booked = async () => {
      const body = session();
      await post(body).expect(201);
      await settle();
      send.mockClear();
      return body.id;
    };
    const failed = new CalendarUnavailable('failed');
    /* Encontro sem sala, daqui a tantos minutos. */
    const soon = async (minutes: number, change: object = {}) => {
      const start = new Date(Date.now() + minutes * 60_000);
      const end = new Date(+start + 1_800_000);
      const email = 'ana@example.com';
      const data = { ...session(), email, start, end, emailedAt: new Date(), ...change };
      return (await prisma.meeting.create({ data })).id;
    };

    it('creates the missing room and sends the link only once', async () => {
      create.mockRejectedValueOnce(failed);
      move.mockResolvedValue(false);
      const id = await booked();
      await run();
      expect((await get(id)).body).toMatchObject({ meetLink, emailed: true });
      expect(send).toHaveBeenCalledTimes(1);
      const [[email]] = send.mock.calls;
      expect(email).toMatchObject({ to: 'ana@example.com', key: `${id}/link/0` });
      expect(email.text).toContain(meetLink);
      await settle();
      await run();
      expect(send).toHaveBeenCalledTimes(1);
    });

    it('keeps trying while Google or the e-mail fails', async () => {
      create.mockRejectedValue(failed);
      move.mockResolvedValue(false);
      const id = await booked();
      await run();
      expect(send).not.toHaveBeenCalled();
      create.mockResolvedValue({ meetLink });
      send.mockRejectedValueOnce(new Error('Resend: 500'));
      await settle();
      await run();
      expect((await get(id)).body).toMatchObject({ meetLink, emailed: false });
      await settle();
      await run();
      expect((await get(id)).body).toMatchObject({ emailed: true });
      expect(send).toHaveBeenCalledTimes(2);
    });

    it('sends the confirmation that failed', async () => {
      send.mockRejectedValueOnce(new Error('Resend: 429'));
      const id = await booked();
      await run();
      expect(send.mock.calls.map(([{ to }]) => to)).toEqual(['ana@example.com']);
      expect((await get(id)).body).toMatchObject({ emailed: true });
    });

    it('leaves alone a meeting that another request may be handling', async () => {
      create.mockRejectedValueOnce(failed);
      await post(session()).expect(201);
      send.mockClear();
      await run();
      expect(move).not.toHaveBeenCalled();
      expect(send).not.toHaveBeenCalled();
    });

    it('takes to Google the move and the cancellation that failed', async () => {
      const id = await booked();
      move.mockRejectedValueOnce(failed);
      const server = request(app.getHttpServer());
      await server
        .patch(`/meetings/${id}`)
        .send({ start: at('09:30') })
        .expect(200);
      await settle();
      send.mockClear();
      await run();
      const when = { start: new Date(at('09:30')), end: new Date(at('10:00')) };
      expect(move).toHaveBeenLastCalledWith(id, when);
      expect(move).toHaveBeenCalledTimes(2);
      expect(send).not.toHaveBeenCalled();

      remove.mockRejectedValueOnce(failed);
      await server.delete(`/meetings/${id}`).expect(200);
      await settle();
      send.mockClear();
      await run();
      await settle();
      await run();
      expect(remove).toHaveBeenCalledTimes(2);
      expect(move).toHaveBeenCalledTimes(2);
      expect(send).not.toHaveBeenCalled();
    });

    it('warns the mentor once when the room is still missing near the time', async () => {
      ping.mockRejectedValue(new CalendarUnavailable('disconnected'));
      await soon(149);
      await soon(240, { email: 'b@example.com' });
      await soon(200, { email: 'c@example.com', meetLink });
      await soon(60, { email: 'd@example.com', canceledAt: new Date() });
      await run();
      await run();
      expect(send).toHaveBeenCalledTimes(1);
      const [[email]] = send.mock.calls;
      expect(email).toMatchObject({ to: 'api-test@example.com', replyTo: 'ana@example.com' });
      expect(email.text).toContain('perdeu o acesso');
      expect(create).not.toHaveBeenCalled();
    });

    it('tries the warning again when it does not go out', async () => {
      ping.mockRejectedValue(failed);
      await soon(100);
      send.mockRejectedValueOnce(new Error('Resend: 500'));
      await run();
      await run();
      expect(send).toHaveBeenCalledTimes(2);
    });
  });

  describe('reminders', () => {
    const run = () => request(app.getHttpServer()).post('/tasks/run').expect(204);
    const HOUR = 3_600_000;
    /* Encontro daqui a tantas horas, com o último e-mail enviado há muito tempo. */
    const inHours = async (hours: number, change: object = {}) => {
      const start = new Date(Date.now() + hours * HOUR);
      const end = new Date(+start + HOUR / 2);
      const person = { email: 'ana@example.com', meetLink, emailedAt: new Date('2026-01-01') };
      const data = { ...session(), start, end, ...person, ...change };
      return (await prisma.meeting.create({ data })).id;
    };
    const keys = () => send.mock.calls.map(([{ key }]) => key);

    it('sends each one a single time, even when the task repeats', async () => {
      const day = await inHours(24);
      const hour = await inHours(1);
      await run();
      await run();
      expect(keys()).toEqual([`${hour}/reminder/hour/0`, `${day}/reminder/day/0`]);
      expect(send.mock.calls[0][0]).toMatchObject({ to: 'ana@example.com' });
      expect(send.mock.calls[0][0].text).toContain(meetLink);
    });

    it('sends both to the same meeting, each in its time', async () => {
      const id = await inHours(24);
      await run();
      const [start, end] = [1, 1.5].map((hours) => new Date(Date.now() + hours * HOUR));
      await prisma.meeting.update({ where: { id }, data: { start, end } });
      await run();
      expect(keys()).toEqual([`${id}/reminder/day/0`, `${id}/reminder/hour/0`]);
    });

    it('stays quiet out of time, for canceled meetings and for who was just told', async () => {
      await inHours(25);
      await inHours(19);
      await inHours(2);
      await inHours(0.1);
      await inHours(1, { canceledAt: new Date() });
      await inHours(23.9, { emailedAt: new Date(Date.now() - 11 * HOUR) });
      await run();
      expect(send).not.toHaveBeenCalled();
    });

    it('tries again when the e-mail fails', async () => {
      await inHours(1);
      send.mockRejectedValueOnce(new Error('Resend: 500'));
      await run();
      await run();
      await run();
      expect(send).toHaveBeenCalledTimes(2);
    });

    it('follows the new time of a meeting that moved', async () => {
      const id = await inHours(24.05);
      await run();
      expect(keys()).toEqual([`${id}/reminder/day/0`]);
      await request(app.getHttpServer())
        .patch(`/meetings/${id}`)
        .send({ start: at('09:00') })
        .expect(200);
      send.mockClear();
      await run();
      expect(send).not.toHaveBeenCalled();

      const [start, end] = [24, 24.5].map((hours) => new Date(Date.now() + hours * HOUR));
      const emailedAt = new Date('2026-01-01');
      await prisma.meeting.update({ where: { id }, data: { start, end, emailedAt } });
      await run();
      expect(keys()).toEqual([`${id}/reminder/day/1`]);
    });
  });

  it('does not find a meeting that does not exist', async () => {
    await get(randomUUID()).expect(404);
    await get('1').expect(400);
  });
});
