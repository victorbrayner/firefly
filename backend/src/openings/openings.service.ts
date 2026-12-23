import { Injectable, Logger } from '@nestjs/common';
import type { Openings } from 'contracts';
import { AvailabilityService } from '../availability/availability.service';
import { BlocksService } from '../blocks/blocks.service';
import { Calendar, type Period } from '../calendar/calendar';
import { addMonths, instantInBrasilia } from '../common/brasilia';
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
    const busy = await this.commitments({ start: now, end });
    const starts = openStarts({ now, week, months, blocks, busy });
    return { months, starts: starts.map((start) => start.toISOString()) };
  }

  // Sem o Google, vale o que o Firefly já sabe: a agenda não some por causa dele.
  private async commitments(period: Period): Promise<Period[]> {
    let timer: NodeJS.Timeout | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('demorou demais')), GOOGLE_PATIENCE);
    });
    try {
      return await Promise.race([this.calendar.busy(period), timeout]);
    } catch (error) {
      this.logger.warn(`Horários sem a Google Agenda: ${(error as Error).message}`);
      return [];
    } finally {
      clearTimeout(timer);
    }
  }
}
