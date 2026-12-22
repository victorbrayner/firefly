import { CreateNoteSchema, NoteListSchema, NoteSchema } from './notes';

const note = {
  id: '6f1c2b8e-4a5d-4c3e-9b7a-1d2e3f4a5b6c',
  title: 'Primeira nota',
  createdAt: '2026-01-01T00:00:00.000Z',
};

describe('notes contract', () => {
  it('accepts a valid note', () => {
    expect(NoteSchema.parse(note)).toEqual(note);
    expect(NoteListSchema.parse([note])).toEqual([note]);
  });

  it('trims the title on creation', () => {
    expect(CreateNoteSchema.parse({ title: '  Café  ' })).toEqual({ title: 'Café' });
  });

  it.each([
    ['empty title', { title: '' }],
    ['blank title', { title: '   ' }],
    ['title over 200 chars', { title: 'a'.repeat(201) }],
    ['missing title', {}],
  ])('rejects %s', (_case, input) => {
    expect(CreateNoteSchema.safeParse(input).success).toBe(false);
  });

  it('rejects a note with a non-uuid id or non-ISO date', () => {
    expect(NoteSchema.safeParse({ ...note, id: '1' }).success).toBe(false);
    expect(NoteSchema.safeParse({ ...note, createdAt: 'ontem' }).success).toBe(false);
  });
});
