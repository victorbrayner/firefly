import { Inject, Injectable, Logger } from '@nestjs/common';
import { ENV, type Env } from '../config/env';
import { reminderEmail, type Reminder } from '../emails/reminder-emails';
import { PrismaService } from '../prisma/prisma.service';
import { toSession } from './meeting-row';
import { NoticesService } from './notices.service';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

type Rule = {
  kind: Reminder;
  sentAt: 'remindedDayAt' | 'remindedHourAt';
  // Quanto falta para o encontro. A tarefa pode adiantar um pouco, daí os 5 minutos; depois do
  // mínimo, o lembrete sairia fora de hora e é deixado de lado.
  most: number;
  least: number;
  // Quem recebeu um aviso há menos tempo que isto acabou de ler o mesmo.
  quiet: number;
};
const RULES: Rule[] = [
  {
    kind: 'hour',
    sentAt: 'remindedHourAt',
    most: HOUR + 5 * MINUTE,
    least: 10 * MINUTE,
    quiet: 30 * MINUTE,
  },
  {
    kind: 'day',
    sentAt: 'remindedDayAt',
    most: 24 * HOUR + 5 * MINUTE,
    least: 20 * HOUR,
    quiet: 12 * HOUR,
  },
];

/* Lembretes ao aluno, na véspera e uma hora antes. Repetir a tarefa não repete o e-mail. */
@Injectable()
export class RemindersService {
  private readonly logger = new Logger(RemindersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notices: NoticesService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async run(): Promise<void> {
    let sent = 0;
    for (const rule of RULES) sent += await this.remind(rule);
    this.logger.log(`Lembretes: ${sent}`);
  }

  private async remind({ kind, sentAt, most, least, quiet }: Rule): Promise<number> {
    const now = new Date();
    const inTime = (ms: number) => new Date(+now + ms);
    const due = {
      canceledAt: null,
      [sentAt]: null,
      start: { gte: inTime(least), lte: inTime(most) },
      OR: [{ emailedAt: null }, { emailedAt: { lt: inTime(-quiet) } }],
    };
    const ids = await this.prisma.meeting.findMany({ where: due, select: { id: true } });
    let sent = 0;
    for (const { id } of ids) {
      // Enquanto a fila andava, o encontro pode ter mudado ou sido cancelado.
      const row = await this.prisma.meeting.findFirst({ where: { ...due, id } });
      if (!row) continue;
      const email = reminderEmail(kind, toSession(row), { siteUrl: this.env.SITE_URL, now });
      if (!(await this.notices.deliver(email))) continue;
      // Se mudou durante o envio, o novo horário terá o seu próprio lembrete.
      await this.prisma.meeting.updateMany({
        where: { id, revision: row.revision },
        data: { [sentAt]: new Date() },
      });
      sent++;
    }
    return sent;
  }
}
