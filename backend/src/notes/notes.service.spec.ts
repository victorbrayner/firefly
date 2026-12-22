import { Test } from '@nestjs/testing';
import { NoteSchema } from 'contracts';
import { PrismaService } from '../prisma/prisma.service';
import { NotesService } from './notes.service';

describe('NotesService', () => {
  const row = {
    id: '6f1c2b8e-4a5d-4c3e-9b7a-1d2e3f4a5b6c',
    title: 'Primeira nota',
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  };
  const prisma = { note: { findMany: jest.fn(), create: jest.fn() } };
  let service: NotesService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [NotesService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(NotesService);
  });

  it('lists notes newest first, in the contract shape', async () => {
    prisma.note.findMany.mockResolvedValue([row]);

    const notes = await service.list();

    expect(prisma.note.findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });
    expect(notes).toEqual([{ ...row, createdAt: '2026-01-01T00:00:00.000Z' }]);
    expect(() => NoteSchema.array().parse(notes)).not.toThrow();
  });

  it('creates a note and returns it in the contract shape', async () => {
    prisma.note.create.mockResolvedValue(row);

    const note = await service.create({ title: 'Primeira nota' });

    expect(prisma.note.create).toHaveBeenCalledWith({ data: { title: 'Primeira nota' } });
    expect(NoteSchema.parse(note)).toEqual(note);
  });
});
