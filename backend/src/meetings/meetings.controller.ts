import { Body, Controller, Get, Headers, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { BookSessionSchema, type BookSession, type Meeting } from 'contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MeetingsService } from './meetings.service';

/* Aberta: o aluno não tem conta. Cada encontro só é visto por quem sabe o id dele. */
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetings: MeetingsService) {}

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
}
