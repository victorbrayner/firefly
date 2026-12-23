import { HttpException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { SESSION_MINUTES, type BookRefusal, type BookSession, type Meeting } from 'contracts';
import { Calendar, type NewEvent } from '../calendar/calendar';
import { withPatience } from '../common/patience';
import { ENV, type Env } from '../config/env';
import { mentorEmail, studentEmail, type BookedSession } from '../emails/booked-emails';
import { Mailer, type Email } from '../emails/mailer';
import { OpeningsService } from '../openings/openings.service';
import { PrismaService } from '../prisma/prisma.service';
import { AttemptsService } from './attempts.service';
import { eventText } from './event-text';
import { refuseFree } from './free-rules';

// O aluno não espera mais que isto pela sala do Meet.
const GOOGLE_PATIENCE = 8000;

type Row = { id: string; start: Date; end: Date; meetLink: string | null; emailedAt: Date | null };

@Injectable()
export class MeetingsService {
  private readonly logger = new Logger(MeetingsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly openings: OpeningsService,
    private readonly calendar: Calendar,
    private readonly attempts: AttemptsService,
    private readonly mailer: Mailer,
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
    const createdAt = new Date();
    const data = { id, start, end, name, email, answers, createdAt };
    const refusal = await this.save(data);
    if (refusal?.reason === 'taken') return this.settle(session);
    if (refusal) throw refused(refusal);

    const { title, description } = eventText(session);
    const meetLink = await this.createEvent({ id, start, end, title, description });
    const emailedAt = await this.sendEmails({ ...data, title, meetLink });
    return toMeeting({ ...data, meetLink, emailedAt });
  }

  private save(data: Omit<BookedSession, 'title' | 'meetLink'>) {
    const { email, start } = data;
    return this.prisma.$transaction(async (tx): Promise<BookRefusal | null> => {
      // Dois pedidos do mesmo e-mail esperam um pelo outro: o segundo já vê o primeiro.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${email}, 0))`;
      const history = await tx.meeting.findMany({
        where: { email },
        select: { start: true, end: true, attendance: true },
      });
      const refusal = refuseFree(history, start, new Date());
      if (refusal) return refusal;
      // Quem decide a disputa pelo horário é o banco: o segundo pedido não grava nada.
      const { count } = await tx.meeting.createMany({ data, skipDuplicates: true });
      return count ? null : { reason: 'taken' };
    });
  }

  async find(id: string): Promise<Meeting> {
    const row = await this.prisma.meeting.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    return toMeeting(row);
  }

  // O horário não está livre: ou foi este mesmo pedido, repetido, ou foi outra pessoa.
  private async settle(session: BookSession): Promise<Meeting> {
    const same = await this.findSame(session);
    if (!same) throw refused({ reason: 'taken' });
    return toMeeting(same);
  }

  private async findSame({ id, start, email }: BookSession): Promise<Row | null> {
    const row = await this.prisma.meeting.findUnique({ where: { id } });
    return row && row.email === email && +row.start === Date.parse(start) ? row : null;
  }

  // O encontro já vale. Sem o Google, ele só fica sem o link por enquanto.
  private async createEvent(event: NewEvent): Promise<string | null> {
    const { id } = event;
    const work = this.calendar.create(event).then(async ({ meetLink }) => {
      await this.prisma.meeting.updateMany({ where: { id }, data: { meetLink } });
      return meetLink;
    });
    try {
      return await withPatience(work, GOOGLE_PATIENCE);
    } catch (error) {
      this.logger.warn(`Encontro marcado sem a sala do Meet: ${(error as Error).message}`);
      return null;
    }
  }

  /* Quando a confirmação saiu para o aluno. Um e-mail que falha não desfaz o encontro. */
  private async sendEmails(session: BookedSession): Promise<Date | null> {
    const [toStudent] = await Promise.all([
      this.send(studentEmail(session, this.env.SITE_URL)),
      this.send(mentorEmail(session, this.env.MENTOR_EMAIL)),
    ]);
    if (!toStudent) return null;
    const emailedAt = new Date();
    await this.prisma.meeting.updateMany({ where: { id: session.id }, data: { emailedAt } });
    return emailedAt;
  }

  private async send(email: Email): Promise<boolean> {
    try {
      await this.mailer.send(email);
      return true;
    } catch (error) {
      this.logger.warn(`E-mail não enviado: ${(error as Error).message}`);
      return false;
    }
  }
}

const refused = (refusal: BookRefusal) =>
  new HttpException(refusal, refusal.reason === 'tooManyAttempts' ? 429 : 409);

const toMeeting = ({ id, start, end, meetLink, emailedAt }: Row): Meeting => ({
  id,
  start: start.toISOString(),
  end: end.toISOString(),
  meetLink,
  emailed: emailedAt !== null,
});
