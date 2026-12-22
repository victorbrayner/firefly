import { z } from 'zod';

// Recurso de exemplo: referência do padrão contracts → backend → frontend.
export const NoteSchema = z.object({
  id: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  createdAt: z.string().datetime(),
});

export const CreateNoteSchema = NoteSchema.pick({ title: true });

export const NoteListSchema = z.array(NoteSchema);

export type Note = z.infer<typeof NoteSchema>;
export type CreateNote = z.infer<typeof CreateNoteSchema>;
