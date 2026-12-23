import { Controller, Delete, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import type { Agenda, AgendaCancel } from 'contracts';
import { MentorGuard } from '../auth/mentor.guard';
import { AgendaService } from './agenda.service';

@Controller('agenda')
@UseGuards(MentorGuard)
export class AgendaController {
  constructor(private readonly agenda: AgendaService) {}

  @Get()
  list(): Promise<Agenda> {
    return this.agenda.list();
  }

  @Delete(':id')
  cancel(@Param('id', ParseUUIDPipe) id: string): Promise<AgendaCancel> {
    return this.agenda.cancel(id);
  }
}
