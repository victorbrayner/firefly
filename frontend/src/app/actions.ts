'use server';

import { CreateNoteSchema } from 'contracts';
import { revalidatePath } from 'next/cache';
import { api } from '@/lib/api';

export type CreateNoteState = { error: string | null };

export async function createNoteAction(
  _previous: CreateNoteState,
  formData: FormData
): Promise<CreateNoteState> {
  const parsed = CreateNoteSchema.safeParse({ title: formData.get('title') });
  if (!parsed.success) {
    return { error: 'Informe um título entre 1 e 200 caracteres.' };
  }

  try {
    await api.createNote(parsed.data);
  } catch {
    return { error: 'Não foi possível salvar a nota. Tente novamente.' };
  }

  revalidatePath('/');
  return { error: null };
}
