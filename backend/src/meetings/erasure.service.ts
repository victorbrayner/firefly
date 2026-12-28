import { randomUUID } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionAnswersSchema, type EraseResult, type FoundStudent } from 'contracts';
import { PrismaService } from '../prisma/prisma.service';
import { AgendaService } from './agenda.service';
import { EventService } from './event.service';

const SourceSchema = SessionAnswersSchema.pick({ source: true });

/* Apaga quem é o aluno e mantém o que serve para contar: quando foi o encontro, se houve
   presença e por onde a pessoa chegou. */
@Injectable()
export class ErasureService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly agenda: AgendaService,
    private readonly event: EventService,
  ) {}

  async find(email: string): Promise<FoundStudent> {
    const rows = await this.prisma.meeting.findMany({
      where: { email },
      orderBy: { createdAt: 'desc' },
    });
    if (!rows.length) return { student: null };
    const upcoming = rows.find(isUpcoming);
    return {
      student: {
        name: rows[0].name,
        meetings: rows.length,
        upcoming: upcoming?.start.toISOString() ?? null,
      },
    };
  }

  async erase(email: string): Promise<EraseResult> {
    const before = await this.prisma.meeting.findMany({ where: { email } });
    if (!before.length) throw new NotFoundException();
    // O aviso de cancelamento precisa sair antes de o e-mail sumir.
    let emailed: boolean | null = null;
    for (const { id } of before.filter(isUpcoming))
      emailed = (await this.agenda.cancel(id)).emailed && emailed !== false;

    // Relê: o cancelamento pode ter deixado um evento para trás.
    const rows = await this.prisma.meeting.findMany({ where: { email } });
    const erasedAt = new Date();
    // Do cancelado sem pendência, o evento já foi apagado.
    const withEvent = rows.filter((row) => !row.canceledAt || row.eventPending);
    const pending = new Set(withEvent.map(({ id }) => id));
    await this.prisma.$transaction(
      rows.map(({ id, answers }) =>
        this.prisma.meeting.update({
          where: { id },
          data: {
            ...(!pending.has(id) && { id: randomUUID() }),
            name: '',
            email: '',
            answers: SourceSchema.safeParse(answers).data ?? {},
            meetLink: null,
            eventPending: pending.has(id),
            erasedAt,
          },
        }),
      ),
    );
    const removed = await Promise.all([...pending].map((id) => this.finish(id)));
    return { emailed, eventsRemoved: removed.every(Boolean) };
  }

  /* O evento leva nome, e-mail e respostas. O id só é trocado depois que ele some, porque é por
     ele que o evento é encontrado; ele também está no link que o aluno recebeu. */
  async finish(id: string): Promise<boolean> {
    if (!(await this.event.remove(id))) return false;
    await this.prisma.meeting.updateMany({ where: { id }, data: { id: randomUUID() } });
    return true;
  }
}

const isUpcoming = ({ canceledAt, end }: { canceledAt: Date | null; end: Date }) =>
  !canceledAt && +end > Date.now();
