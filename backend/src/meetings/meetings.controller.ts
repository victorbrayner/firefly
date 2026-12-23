import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import {
  BookSessionSchema,
  MoveSessionSchema,
  type BookSession,
  type Meeting,
  type MoveSession,
} from 'contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { ChangesService } from './changes.service';
import { MeetingsService } from './meetings.service';

/* Aberta: o aluno não tem conta. Cada encontro só é visto por quem sabe o id dele. */
@Controller('meetings')
export class MeetingsController {
  constructor(
    private readonly meetings: MeetingsService,
    private readonly changes: ChangesService,
  ) {}

  @Post()
  book(
    @Body(new ZodValidationPipe(BookSessionSchema)) session: BookSession,
    // Enviado pelo servidor do frontend, o único que fala com a API.
    @Headers('x-student-ip') ip: string | undefined,
  ): Promise<Meeting> {
    return this.meetings.book(session, ip);
  }

  @Get(':id')
  find(@Param('id', ParseUUIDPipe) id: string): Promise<Meeting> {
    return this.meetings.find(id);
  }

  @Patch(':id')
  move(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(MoveSessionSchema)) { start }: MoveSession,
    @Headers('x-student-ip') ip: string | undefined,
  ): Promise<Meeting> {
    return this.changes.move(id, start, ip);
  }

  @Delete(':id')
  cancel(@Param('id', ParseUUIDPipe) id: string): Promise<Meeting> {
    return this.changes.cancel(id);
  }
}
