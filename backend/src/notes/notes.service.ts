import { Injectable } from '@nestjs/common';
import type { CreateNote, Note } from 'contracts';
import { PrismaService } from '../prisma/prisma.service';

type NoteRow = { id: string; title: string; createdAt: Date };

// Converte a linha do banco para o shape do contrato (datas em ISO string).
function toNote(row: NoteRow): Note {
  return { id: row.id, title: row.title, createdAt: row.createdAt.toISOString() };
}

@Injectable()
export class NotesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<Note[]> {
    const rows = await this.prisma.note.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(toNote);
  }

  async create(input: CreateNote): Promise<Note> {
    const row = await this.prisma.note.create({ data: { title: input.title } });
    return toNote(row);
  }
}
