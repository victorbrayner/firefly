import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateNoteSchema, type CreateNote, type Note } from 'contracts';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { NotesService } from './notes.service';

@Controller('notes')
export class NotesController {
  constructor(private readonly notes: NotesService) {}

  @Get()
  list(): Promise<Note[]> {
    return this.notes.list();
  }

  @Post()
  create(@Body(new ZodValidationPipe(CreateNoteSchema)) body: CreateNote): Promise<Note> {
    return this.notes.create(body);
  }
}
