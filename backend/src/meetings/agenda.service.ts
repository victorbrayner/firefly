import { ConflictException, Inject, Injectable } from '@nestjs/common';
import type { Agenda, AgendaCancel, AgendaMeeting } from 'contracts';
import type { Period } from '../calendar/calendar';
import { ENV, type Env } from '../config/env';
import { canceledByMentorEmail } from '../emails/change-emails';
import { PrismaService } from '../prisma/prisma.service';
import { ChangesService } from './changes.service';
import { EventService } from './event.service';
import { toMeeting, toSession, type MeetingRow } from './meeting-row';
import { NoticesService } from './notices.service';

/* A agenda do mentor. O Firefly é a fonte de verdade: o que muda direto no Google só gera
   um alerta. */
@Injectable()
export class AgendaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly changes: ChangesService,
    private readonly event: EventService,
    private readonly notices: NoticesService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async list(): Promise<Agenda> {
    const rows = await this.prisma.meeting.findMany({
      where: { canceledAt: null, end: { gt: new Date() } },
      orderBy: { start: 'asc' },
    });
    const { google, periods } = await this.event.check(rows);
    return {
      google,
      meetings: rows.map((row) => {
        const { id, start, end, meetLink } = toMeeting(row);
        const { name, email, answers } = toSession(row);
        const event = problemOf(row, periods.get(id));
        return { id, start, end, meetLink, name, email, answers, event };
      }),
    };
  }

  /* Sem o prazo de 24 horas do aluno: vale até o encontro terminar. */
  async cancel(id: string): Promise<AgendaCancel> {
    const before = await this.changes.load(id);
    // O aluno pode ter cancelado enquanto a tela estava aberta.
    if (before.canceledAt) return { emailed: true, eventRemoved: true };
    if (+before.end <= Date.now()) throw new ConflictException();
    const { row, eventUpdated, first } = await this.changes.close(id);
    if (!first) return { emailed: true, eventRemoved: true };
    const email = canceledByMentorEmail(toSession(row), { siteUrl: this.env.SITE_URL });
    const emailedAt = await this.notices.send(row, email);
    return { emailed: emailedAt !== null, eventRemoved: eventUpdated };
  }
}

/* `found` é indefinido quando não deu para conferir, e nulo quando o evento não está lá. */
function problemOf(row: MeetingRow, found?: Period | null): AgendaMeeting['event'] {
  // Sem sala, o evento talvez nunca tenha sido criado: não foi o mentor que apagou.
  if (found === null) return row.meetLink ? { problem: 'missing' } : null;
  if (!found || +found.start === +row.start) return null;
  return { problem: 'moved', start: found.start.toISOString() };
}
