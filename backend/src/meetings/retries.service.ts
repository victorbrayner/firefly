import { Inject, Injectable, Logger } from '@nestjs/common';
import { Calendar, CalendarUnavailable } from '../calendar/calendar';
import { withPatience } from '../common/patience';
import { ENV, type Env } from '../config/env';
import { linkStudentEmail, noLinkMentorEmail } from '../emails/retry-emails';
import { PrismaService } from '../prisma/prisma.service';
import { ErasureService } from './erasure.service';
import { EventService } from './event.service';
import { toSession } from './meeting-row';
import { NoticesService } from './notices.service';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
// Um encontro que acabou de mudar ainda pode estar sendo tratado por outro pedido.
const SETTLED = 2 * MINUTE;
// A tarefa roda a cada 30 minutos: com esta folga, o aviso sai antes das 2 horas finais.
const WARN_BEFORE = 150 * MINUTE;
// O Netlify interrompe a tarefa aos 30 segundos. O que não couber fica para a próxima vez.
const EVENTS_UNTIL = 12 * SECOND;
const EMAILS_UNTIL = 20 * SECOND;

/* Conserta o que o Google ou o envio de e-mails deixaram para trás. Repetir não faz mal. */
@Injectable()
export class RetriesService {
  private readonly logger = new Logger(RetriesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly calendar: Calendar,
    private readonly event: EventService,
    private readonly erasure: ErasureService,
    private readonly notices: NoticesService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async run(): Promise<void> {
    const began = Date.now();
    const google = await this.checkGoogle();
    const fixed = google === 'ok' ? await this.fixEvents(began) : [];
    const warned = await this.warnMissingLinks(google === 'disconnected');
    const emailed = await this.sendPending(began, fixed);
    this.logger.log(
      `Google: ${google}; eventos: ${fixed.length}; e-mails: ${emailed}; avisos: ${warned}`,
    );
  }

  /* Também é assim que se descobre logo uma autorização revogada. */
  private async checkGoogle(): Promise<'ok' | CalendarUnavailable['reason']> {
    try {
      await withPatience(this.calendar.ping(), 8 * SECOND);
      return 'ok';
    } catch (error) {
      return error instanceof CalendarUnavailable ? error.reason : 'failed';
    }
  }

  /* Cria as salas que faltam e leva ao Google as mudanças, os cancelamentos e as exclusões de
     dados que falharam. */
  private async fixEvents(began: number): Promise<string[]> {
    const rows = await this.prisma.meeting.findMany({
      where: {
        updatedAt: { lt: new Date(began - SETTLED) },
        OR: [
          { end: { gt: new Date(began) }, eventPending: true },
          { end: { gt: new Date(began) }, canceledAt: null, meetLink: null },
          // Dados apagados: o evento some mesmo que o encontro seja antigo.
          { erasedAt: { not: null }, eventPending: true },
        ],
      },
      orderBy: { start: 'asc' },
    });
    const fixed: string[] = [];
    for (const row of rows) {
      if (Date.now() - began > EVENTS_UNTIL) break;
      const done = row.erasedAt
        ? await this.erasure.finish(row.id)
        : row.canceledAt
          ? await this.event.remove(row.id)
          : (await this.event.move(toSession(row), row.meetLink)).updated;
      if (done) fixed.push(row.id);
    }
    return fixed;
  }

  /* O último e-mail do aluno falhou, ou a sala ficou pronta depois dele. */
  private async sendPending(began: number, fixed: string[]): Promise<number> {
    const pending = {
      canceledAt: null,
      start: { gt: new Date(began) },
      meetLink: { not: null },
      emailedAt: null,
    };
    const rows = await this.prisma.meeting.findMany({
      where: {
        ...pending,
        OR: [{ updatedAt: { lt: new Date(began - SETTLED) } }, { id: { in: fixed } }],
      },
      orderBy: { start: 'asc' },
      select: { id: true },
    });
    let sent = 0;
    for (const { id } of rows) {
      if (Date.now() - began > EMAILS_UNTIL) break;
      // Enquanto a fila andava, o aluno pode ter mudado ou cancelado.
      const row = await this.prisma.meeting.findFirst({ where: { id, ...pending } });
      if (
        row &&
        (await this.notices.send(row, linkStudentEmail(toSession(row), this.env.SITE_URL)))
      )
        sent++;
    }
    return sent;
  }

  private async warnMissingLinks(disconnected: boolean): Promise<number> {
    const now = Date.now();
    const rows = await this.prisma.meeting.findMany({
      where: {
        canceledAt: null,
        meetLink: null,
        linkWarnedAt: null,
        start: { gt: new Date(now), lte: new Date(now + WARN_BEFORE) },
      },
    });
    let warned = 0;
    for (const row of rows) {
      const { MENTOR_EMAIL: mentor, SITE_URL: siteUrl } = this.env;
      const email = noLinkMentorEmail(toSession(row), { mentor, siteUrl, disconnected });
      if (!(await this.notices.deliver(email))) continue;
      const linkWarnedAt = new Date();
      await this.prisma.meeting.updateMany({ where: { id: row.id }, data: { linkWarnedAt } });
      warned++;
    }
    return warned;
  }
}
