import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { BookSessionSchema, type BookSession, type Meeting } from 'contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { MeetingsService } from './meetings.service';

/* Aberta: o aluno não tem conta. Cada encontro só é visto por quem sabe o id dele. */
@Controller('meetings')
export class MeetingsController {
  constructor(private readonly meetings: MeetingsService) {}

  @Post()
  book(@Body(new ZodValidationPipe(BookSessionSchema)) session: BookSession): Promise<Meeting> {
    return this.meetings.book(session);
  }

  @Get(':id')
  find(@Param('id', ParseUUIDPipe) id: string): Promise<Meeting> {
    return this.meetings.find(id);
  }
}
