import { randomUUID } from 'node:crypto';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  MoveEventSchema,
  type BusyList,
  type CalendarEvent,
  type CalendarStatus,
  type MoveEvent,
} from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { withPatience } from '../common/patience';
import { Calendar, CalendarUnavailable } from './calendar';

const HOUR = 3_600_000;
const halfHour = (start: Date) => ({ start, end: new Date(+start + HOUR / 2) });

/* Conferência da ligação com o Google, feita pelo mentor com um encontro de teste. */
@Controller('calendar')
@UseGuards(MentorGuard)
export class CalendarController {
  constructor(private readonly calendar: Calendar) {}

  /* Para avisar em toda a área do mentor. Sem resposta rápida, fica como falha passageira. */
  @Get('status')
  async status(): Promise<CalendarStatus> {
    try {
      await withPatience(this.calendar.ping(), 4000);
      return { google: 'ok' };
    } catch (error) {
      return { google: error instanceof CalendarUnavailable ? error.reason : 'failed' };
    }
  }

  @Get('busy')
  async busy(): Promise<BusyList> {
    const start = new Date();
    const periods = await this.calendar.busy({ start, end: new Date(+start + 7 * 24 * HOUR) });
    return periods.map((item) => ({
      start: item.start.toISOString(),
      end: item.end.toISOString(),
    }));
  }

  @Post('test')
  async create(): Promise<CalendarEvent> {
    const id = randomUUID();
    // Amanhã, na próxima hora cheia.
    const when = halfHour(new Date(Math.ceil(Date.now() / HOUR) * HOUR + 24 * HOUR));
    const { meetLink } = await this.calendar.create({
      id,
      ...when,
      title: 'Teste do Firefly',
      description: 'Criado para conferir a ligação com a Google Agenda. Pode apagar.',
    });
    return { id, start: when.start.toISOString(), end: when.end.toISOString(), meetLink };
  }

  @Patch('test/:id')
  @HttpCode(204)
  async move(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(MoveEventSchema)) { start }: MoveEvent,
  ): Promise<void> {
    if (!(await this.calendar.move(id, halfHour(new Date(start))))) throw new NotFoundException();
  }

  @Delete('test/:id')
  @HttpCode(204)
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.calendar.remove(id);
  }
}
