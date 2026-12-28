import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CHANGE_LIMIT_HOURS, SESSION_MINUTES, type ChangeRefusal, type Meeting } from 'contracts';
import { ENV, type Env } from '../config/env';
import {
  canceledMentorEmail,
  canceledStudentEmail,
  movedMentorEmail,
  movedStudentEmail,
} from '../emails/change-emails';
import { OpeningsService } from '../openings/openings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsService } from './attempts.service';
import { EventService } from './event.service';
import { pastSessionFields, refuseFree } from './free-rules';
import { refused, toMeeting, toSession, type MeetingRow } from './meeting-row';
import { NoticesService } from './notices.service';

const HOUR = 3_600_000;

/* Mudança de horário e cancelamento, pedidos por quem tem o link do encontro. */
@Injectable()
export class ChangesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly openings: OpeningsService,
    private readonly attempts: AttemptsService,
    private readonly event: EventService,
    private readonly notices: NoticesService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async move(id: string, wanted: string, ip?: string): Promise<Meeting> {
    const before = await this.load(id);
    const start = new Date(wanted);
    if (before.canceledAt) throw refused({ reason: 'canceled' });
    // Pedido repetido: já está neste horário.
    if (+before.start === +start) return toMeeting(before);
    this.checkDeadline(before);
    // Uma mudança por encontro.
    if (before.revision > 0) throw refused({ reason: 'alreadyMoved' });
    if (!(await this.attempts.allow(ip))) throw refused({ reason: 'tooManyAttempts' });
    const { starts } = await this.openings.list();
    if (!starts.includes(start.toISOString())) throw refused({ reason: 'taken' });

    // O horário antigo só é solto quando o novo é gravado, na mesma operação.
    const end = new Date(+start + SESSION_MINUTES * 60_000);
    const refusal = await this.save(before, start, end);
    if (refusal) throw refused(refusal);

    const row = await this.load(id);
    const { updated, meetLink } = await this.event.move(toSession(row), row.meetLink);
    const session = { ...toSession(row), meetLink };
    const emailedAt = await this.notices.send(
      session,
      movedStudentEmail(session, { siteUrl: this.env.SITE_URL }),
      movedMentorEmail(session, before.start, {
        mentor: this.env.MENTOR_EMAIL,
        eventUpdated: updated,
      }),
    );
    return toMeeting({ ...row, meetLink, emailedAt });
  }

  async cancel(id: string): Promise<Meeting> {
    const before = await this.load(id);
    if (before.canceledAt) return toMeeting(before);
    this.checkDeadline(before);
    const { row, eventUpdated, first } = await this.close(id);
    if (!first) return toMeeting(row);
    const session = toSession(row);
    const emailedAt = await this.notices.send(
      session,
      canceledStudentEmail(session, { siteUrl: this.env.SITE_URL }),
      canceledMentorEmail(session, { mentor: this.env.MENTOR_EMAIL, eventUpdated }),
    );
    return toMeeting({ ...row, emailedAt });
  }

  /* Cancela e apaga o evento. `first` é falso quando outro pedido cancelou antes, e então é
     ele que cuida dos avisos. */
  async close(id: string) {
    const { count } = await this.prisma.meeting.updateMany({
      where: { id, canceledAt: null },
      data: { canceledAt: new Date(), emailedAt: null },
    });
    const row = await this.load(id);
    const first = count > 0;
    return { row, first, eventUpdated: first && (await this.event.remove(id)) };
  }

  async load(id: string): Promise<MeetingRow> {
    const row = await this.prisma.meeting.findFirst({ where: { id, erasedAt: null } });
    if (!row) throw new NotFoundException();
    return row;
  }

  private checkDeadline({ start }: MeetingRow): void {
    if (+start - Date.now() < CHANGE_LIMIT_HOURS * HOUR) throw refused({ reason: 'tooLate' });
  }

  private async save(
    { id, email, revision }: MeetingRow,
    start: Date,
    end: Date,
  ): Promise<ChangeRefusal | null> {
    const history = await this.prisma.meeting.findMany({
      where: { email, canceledAt: null, id: { not: id } },
      select: pastSessionFields,
    });
    // Só o intervalo vale aqui: a pessoa já tem este encontro, não está pedindo outro.
    const refusal = refuseFree(history, start, new Date());
    if (refusal?.reason === 'tooSoon') return refusal;
    try {
      const { count } = await this.prisma.meeting.updateMany({
        where: { id, revision, canceledAt: null },
        data: {
          start,
          end,
          revision: revision + 1,
          emailedAt: null,
          linkWarnedAt: null,
          remindedDayAt: null,
          remindedHourAt: null,
        },
      });
      // Outra mudança passou na frente, em outra aba.
      return count ? null : { reason: 'taken' };
    } catch (error) {
      // O banco recusa encontros que se cruzam; confere se foi isso.
      const rival = await this.prisma.meeting.findFirst({
        where: { id: { not: id }, canceledAt: null, start: { lt: end }, end: { gt: start } },
      });
      if (rival) return { reason: 'taken' };
      throw error;
    }
  }
}
