import { Injectable, Logger } from '@nestjs/common';
import type { Openings } from 'contracts';
import { AvailabilityService } from '../availability/availability.service';
import { BlocksService } from '../blocks/blocks.service';
import { Calendar, type Period } from '../calendar/calendar';
import { addMonths, instantInBrasilia } from '../common/brasilia';
import { withPatience } from '../common/patience';
import { PrismaService } from '../prisma/prisma.service';
import { ReleasesService } from '../releases/releases.service';
import { openStarts } from './open-starts';

// O aluno não espera mais que isto pelo Google.
const GOOGLE_PATIENCE = 4000;

@Injectable()
export class OpeningsService {
  private readonly logger = new Logger(OpeningsService.name);

  constructor(
    private readonly availability: AvailabilityService,
    private readonly blocks: BlocksService,
    private readonly releases: ReleasesService,
    private readonly calendar: Calendar,
    private readonly prisma: PrismaService,
  ) {}

  async list(): Promise<Openings> {
    const now = new Date();
    const [week, blocks, months] = await Promise.all([
      this.availability.week(),
      this.blocks.list(),
      this.releases.list(),
    ]);
    const last = months[months.length - 1];
    if (!last || week.every((ranges) => !ranges.length)) return { months, starts: [] };

    const end = instantInBrasilia(`${addMonths(last, 1)}-01`, '00:00');
    const [meetings, commitments] = await Promise.all([
      this.prisma.meeting.findMany({
        where: { canceledAt: null, start: { lt: end }, end: { gt: now } },
        select: { start: true, end: true },
      }),
      this.commitments({ start: now, end }),
    ]);
    const busy = [...meetings, ...commitments];
    const starts = openStarts({ now, week, months, blocks, busy });
    return { months, starts: starts.map((start) => start.toISOString()) };
  }

  // Sem o Google, vale o que o Firefly já sabe: a agenda não some por causa dele.
  private async commitments(period: Period): Promise<Period[]> {
    try {
      return await withPatience(this.calendar.busy(period), GOOGLE_PATIENCE);
    } catch (error) {
      this.logger.warn(`Horários sem a Google Agenda: ${(error as Error).message}`);
      return [];
    }
  }
}
