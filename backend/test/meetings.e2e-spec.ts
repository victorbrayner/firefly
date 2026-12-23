import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { BookRefusalSchema, ChangeRefusalSchema, MeetingSchema, OpeningsSchema } from 'contracts';
import * as request from 'supertest';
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
import { createMentorApp } from './mentor-app';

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
        .useValue({ busy, create, move, remove })
        .overrideProvider(Mailer)
        .useValue({ send }),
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

  it('does not find a meeting that does not exist', async () => {
    await get(randomUUID()).expect(404);
    await get('1').expect(400);
  });
});
