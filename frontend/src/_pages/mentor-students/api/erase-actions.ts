'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import {
  EraseResultSchema,
  FoundStudentSchema,
  type EraseResult,
  type FoundStudent,
} from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* Nulo quando não deu para procurar. */
export async function findStudentAction(email: string): Promise<FoundStudent | null> {
  try {
    return await mentorRequest('/students/search', FoundStudentSchema, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error('O aluno não foi procurado.', error);
    return null;
  }
}

/* Nulo quando não há certeza de que os dados foram apagados. */
export async function eraseStudentAction(email: string): Promise<EraseResult | null> {
  try {
    const result = await mentorRequest('/students/erase', EraseResultSchema, {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    revalidatePath(routes.mentor, 'layout');
    return result;
  } catch (error) {
    unstable_rethrow(error);
    console.error('Os dados do aluno não foram apagados.', error);
    return null;
  }
}
