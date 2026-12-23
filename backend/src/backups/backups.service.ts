import { Inject, Injectable, Logger } from '@nestjs/common';
import type { BackupStatus } from 'contracts';
import { addDays, dayInBrasilia, instantInBrasilia } from '../common/brasilia';
import { withPatience } from '../common/patience';
import { ENV, type Env } from '../config/env';
import { backupFailedEmail, type BackupProblem } from '../emails/backup-emails';
import { Mailer } from '../emails/mailer';
import { PrismaService } from '../prisma/prisma.service';
import { BackupFile } from './backup-file';
import { BackupStore } from './backup-store';

const SECOND = 1000;
// O Netlify interrompe a tarefa aos 30 segundos: sem tempo, a cópia fica para a próxima vez.
const START_UNTIL = 10 * SECOND;
const PATIENCE = 12 * SECOND;
// Contando a de hoje.
const KEEP_DAYS = 30;
// As primeiras tentativas são de madrugada: até esta hora, uma falha passageira se resolve só.
const WARN_FROM = '06:00';

const fileName = (day: string) => `firefly-${day}.sql.gz`;
const toDate = (day: string) => new Date(day);
const toDay = (date: Date) => date.toISOString().slice(0, 10);

/* Uma cópia por dia, na primeira passada da tarefa. Se falhar, tenta de novo a cada 30 minutos. */
@Injectable()
export class BackupsService {
  private readonly logger = new Logger(BackupsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly file: BackupFile,
    private readonly store: BackupStore,
    private readonly mailer: Mailer,
    @Inject(ENV) private readonly env: Env,
  ) {}

  async run(began: number): Promise<void> {
    const now = new Date();
    if (+now - began > START_UNTIL) return this.logger.warn('Cópia adiada: faltou tempo');
    const today = dayInBrasilia(now);
    const day = toDate(today);
    const row = await this.prisma.backup.upsert({ where: { day }, create: { day }, update: {} });
    if (row.savedAt) return;

    const problem = await this.copy(today);
    if (!problem) {
      await this.prisma.backup.update({ where: { day }, data: { savedAt: new Date() } });
      const old = toDate(addDays(today, -KEEP_DAYS));
      await this.prisma.backup.deleteMany({ where: { day: { lte: old } } });
      return this.logger.log('Cópia guardada');
    }
    if (row.warnedAt || now < instantInBrasilia(today, WARN_FROM)) return;
    if (await this.warn(today, problem))
      await this.prisma.backup.update({ where: { day }, data: { warnedAt: new Date() } });
  }

  async status(): Promise<BackupStatus> {
    const [access, last, first] = await Promise.all([
      this.checkAccess(),
      this.prisma.backup.findFirst({
        where: { savedAt: { not: null } },
        orderBy: { day: 'desc' },
      }),
      this.prisma.backup.findFirst({ orderBy: { day: 'asc' } }),
    ]);
    const lastDay = last && toDay(last.day);
    if (access !== 'ok') return { status: access, lastDay };
    // Sem nenhuma cópia ainda, conta desde a primeira tentativa.
    const since = last ?? first;
    const yesterday = toDate(addDays(dayInBrasilia(new Date()), -1));
    return { status: since && since.day < yesterday ? 'late' : 'ok', lastDay };
  }

  private async copy(today: string): Promise<BackupProblem | null> {
    const access = await this.checkAccess();
    if (access !== 'ok') return access;
    try {
      const oldest = fileName(addDays(today, 1 - KEEP_DAYS));
      const work = async () =>
        this.store.save({ name: fileName(today), content: await this.file.create(today) }, oldest);
      await withPatience(work(), PATIENCE);
      return null;
    } catch (error) {
      // Só o começo da mensagem do nosso código ou do banco; nunca o conteúdo da cópia.
      this.logger.warn(`Cópia não guardada: ${shortReason(error)}`);
      // O próprio Google pode ter acabado de dizer que a autorização não vale mais.
      const now = await this.checkAccess();
      return now === 'ok' ? 'failed' : now;
    }
  }

  private async checkAccess(): Promise<'ok' | 'disconnected' | 'notAllowed'> {
    const account = await this.prisma.googleAccount.findUnique({
      where: { email: this.env.MENTOR_EMAIL },
      select: { canBackup: true },
    });
    if (!account) return 'disconnected';
    return account.canBackup ? 'ok' : 'notAllowed';
  }

  private async warn(today: string, problem: BackupProblem): Promise<boolean> {
    const { MENTOR_EMAIL: mentor, SITE_URL: siteUrl } = this.env;
    try {
      await this.mailer.send(backupFailedEmail(today, problem, { mentor, siteUrl }));
      return true;
    } catch (error) {
      this.logger.warn(`Aviso da cópia não enviado: ${shortReason(error)}`);
      return false;
    }
  }
}

// Erros do banco trazem a consulta e os dados nas linhas seguintes.
const shortReason = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message.trim().split('\n')[0]}` : 'sem detalhe';
