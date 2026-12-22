import { NoteListSchema, NoteSchema, type CreateNote, type Note } from 'contracts';
import { request } from '@/shared/api';

export const listNotes = (): Promise<Note[]> => request('/notes', NoteListSchema);

export const createNote = (input: CreateNote): Promise<Note> =>
  request('/notes', NoteSchema, { method: 'POST', body: JSON.stringify(input) });
