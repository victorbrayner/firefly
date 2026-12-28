import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { SESSION_MINUTES, type BookRefusal, type BookSession, type Meeting } from 'contracts';
import { ENV, type Env } from '../config/env';
import { mentorEmail, studentEmail } from '../emails/booked-emails';
import { OpeningsService } from '../openings/openings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsService } from './attempts.service';
import { reachedDayLimit } from './day-limit';
import { EventService } from './event.service';
import { pastSessionFields, refuseFree } from './free-rules';
import { refused, toMeeting, toSession, type MeetingRow } from './meeting-row';
import { NoticesService } from './notices.service';

type NewRow = Pick<MeetingRow, 'id' | 'start' | 'end' | 'name' | 'email'> &
  Pick<BookSession, 'answers'>;

@Injectable()
export class MeetingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openings: OpeningsService,
    private readonly attempts: AttemptsService,
    private readonly event: EventService,
    private readonly notices: NoticesService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async book(session: BookSession, ip?: string): Promise<Meeting> {
    const { id, name, email, answers } = session;
    // A resposta anterior pode ter se perdido no caminho: devolve o que já foi marcado.
    const repeated = await this.findSame(session);
    if (repeated) return toMeeting(repeated);

    if (!(await this.attempts.allow(ip))) throw refused({ reason: 'tooManyAttempts' });

    const start = new Date(session.start);
    const { starts } = await this.openings.list();
    if (!starts.includes(start.toISOString())) return this.settle(session);

    const end = new Date(+start + SESSION_MINUTES * 60_000);
    const refusal = await this.save({ id, start, end, name, email, answers });
    if (refusal?.reason === 'taken') return this.settle(session);
    if (refusal) throw refused(refusal);

    const row = await this.load(id);
    const meetLink = await this.event.create(toSession(row));
    const booked = { ...toSession(row), meetLink };
    const emailedAt = await this.notices.send(
      booked,
      studentEmail(booked, this.env.SITE_URL),
      mentorEmail(booked, this.env.MENTOR_EMAIL),
    );
    return toMeeting({ ...row, meetLink, emailedAt });
  }

  async find(id: string): Promise<Meeting> {
    return toMeeting(await this.load(id));
  }

  private save(data: NewRow) {
    const { email, start } = data;
    return this.prisma.$transaction(async (tx): Promise<BookRefusal | null> => {
      // Dois pedidos do mesmo e-mail esperam um pelo outro: o segundo já vê o primeiro.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`;
      const history = await tx.meeting.findMany({
        where: { email, canceledAt: null },
        select: pastSessionFields,
      });
      const refusal = refuseFree(history, start, new Date());
      if (refusal) return refusal;
      if (await reachedDayLimit(tx, email, this.env.DAY_LIMIT)) return { reason: 'dayLimit' };
      // Quem decide a disputa pelo horário é o banco: o segundo pedido não grava nada.
      const { count } = await tx.meeting.createMany({ data, skipDuplicates: true });
      return count ? null : { reason: 'taken' };
    });
  }

  private async load(id: string): Promise<MeetingRow> {
    const row = await this.prisma.meeting.findFirst({ where: { id, erasedAt: null } });
    if (!row) throw new NotFoundException();
    return row;
  }

  // O horário não está livre: ou foi este mesmo pedido, repetido, ou foi outra pessoa.
  private async settle(session: BookSession): Promise<Meeting> {
    const same = await this.findSame(session);
    if (!same) throw refused({ reason: 'taken' });
    return toMeeting(same);
  }

  private async findSame({ id, start, email }: BookSession): Promise<MeetingRow | null> {
    const row = await this.prisma.meeting.findUnique({ where: { id } });
    const same = row?.email === email && +row.start === Date.parse(start) && !row.canceledAt;
    return same ? row : null;
  }
}
