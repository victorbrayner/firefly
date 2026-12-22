'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { BlockListSchema, type Block } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* Devolvem a lista atualizada, ou nulo se nada foi salvo. */
export async function blockAction(block: Block): Promise<Block[] | null> {
  return change('/blocks', { method: 'POST', body: JSON.stringify(block) });
}

export async function unblockAction({ first, last }: Block): Promise<Block[] | null> {
  const path = [first, last].map(encodeURIComponent).join('/');
  return change(`/blocks/${path}`, { method: 'DELETE' });
}

async function change(path: string, init: RequestInit): Promise<Block[] | null> {
  try {
    const blocks = await mentorRequest(path, BlockListSchema, init);
    revalidatePath(routes.mentorHours);
    return blocks;
  } catch (error) {
    unstable_rethrow(error);
    console.error('Os dias sem atendimento não foram salvos.', error);
    return null;
  }
}
