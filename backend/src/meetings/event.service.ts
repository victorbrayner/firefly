import { Injectable, Logger } from '@nestjs/common';
import { Calendar, CalendarUnavailable, type NewEvent, type Period } from '../calendar/calendar';
import { withPatience } from '../common/patience';
import { PrismaService } from '../prisma/prisma.service';

// O aluno não espera mais que isto pelo Google.
const GOOGLE_PATIENCE = 8000;
// Para só conferir, menos: a agenda abre sem isso.
const CHECK_PATIENCE = 4000;

/* O evento de cada encontro na agenda do mentor. O encontro vale mesmo sem ele: aqui,
   falha do Google vira nulo ou falso, nunca erro. */
@Injectable()
export class EventService {
  private readonly logger = new Logger(EventService.name);

  constructor(
    private readonly calendar: Calendar,
    private readonly prisma: PrismaService,
  ) {}

  /* O link da sala, ou nulo enquanto ela não existe. */
  create(event: NewEvent): Promise<string | null> {
    return this.attempt('criar', this.createAndSave(event));
  }

  /* Leva o evento para o novo horário; cria um se ele nunca existiu. */
  async move(event: NewEvent, meetLink: string | null) {
    const { id, start, end } = event;
    const work = this.calendar
      .move(id, { start, end })
      .then((moved) => (moved && meetLink ? meetLink : this.createAndSave(event)))
      .then((link) => ({ link }));
    const result = await this.attempt('mudar', work);
    await this.mark(id, result === null);
    return { updated: result !== null, meetLink: result?.link ?? meetLink };
  }

  async remove(id: string): Promise<boolean> {
    const work = this.calendar.remove(id).then(() => true);
    const removed = (await this.attempt('apagar', work)) ?? false;
    await this.mark(id, !removed);
    return removed;
  }

  /* O que ficou pendente é tentado de novo (retries.service.ts). */
  private async mark(id: string, eventPending: boolean): Promise<void> {
    await this.prisma.meeting.updateMany({
      where: { id, eventPending: !eventPending },
      data: { eventPending },
    });
  }

  /* Onde cada evento está no Google: nulo se não está mais lá, ausente se não deu para ver. */
  async check(meetings: (Period & { id: string })[]) {
    try {
      const work = this.calendar.locate(meetings);
      return { google: 'ok' as const, periods: await withPatience(work, CHECK_PATIENCE) };
    } catch (error) {
      this.logger.warn(`Agenda sem conferir o Google: ${(error as Error).message}`);
      const google = error instanceof CalendarUnavailable ? error.reason : ('failed' as const);
      return { google, periods: new Map<string, Period | null>() };
    }
  }

  private async createAndSave(event: NewEvent): Promise<string | null> {
    const { meetLink } = await this.calendar.create(event);
    // Com uma sala nova, o aluno ainda precisa receber o link.
    if (meetLink)
      await this.prisma.meeting.updateMany({
        where: { id: event.id },
        data: { meetLink, emailedAt: null },
      });
    return meetLink;
  }

  private async attempt<T>(action: string, work: Promise<T>): Promise<T | null> {
    try {
      return await withPatience(work, GOOGLE_PATIENCE);
    } catch (error) {
      this.logger.warn(`Não deu para ${action} o evento: ${(error as Error).message}`);
      return null;
    }
  }
}
