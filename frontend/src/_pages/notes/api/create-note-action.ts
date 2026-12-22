'use server';

import { CreateNoteSchema } from 'contracts';
import { revalidatePath } from 'next/cache';
import { isExampleHidden } from '../model/visibility';
import { createNote } from './notes';

export type CreateNoteState = { error: string | null };

export async function createNoteAction(
  _previous: CreateNoteState,
  formData: FormData
): Promise<CreateNoteState> {
  if (isExampleHidden()) return { error: 'Indisponível.' };
  const parsed = CreateNoteSchema.safeParse({ title: formData.get('title') });
  if (!parsed.success) {
    return { error: 'Informe um título entre 1 e 200 caracteres.' };
  }

  try {
    await createNote(parsed.data);
  } catch {
    return { error: 'Não foi possível salvar a nota. Tente novamente.' };
  }

  revalidatePath('/notas');
  return { error: null };
}
