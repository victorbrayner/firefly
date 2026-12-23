'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ChangeRefusalSchema, MeetingSchema } from 'contracts';
import { readRefusal, request } from '@/shared/api';
import { routes } from '@/shared/config';

/* Falso quando vale tentar de novo. Se a API recusou, a página atualizada explica por quê. */
export async function cancelSessionAction(id: string): Promise<boolean> {
  try {
    await request(`/meetings/${encodeURIComponent(id)}`, MeetingSchema, { method: 'DELETE' });
  } catch (error) {
    unstable_rethrow(error);
    if (!readRefusal(error, ChangeRefusalSchema)) {
      console.error('O encontro não foi cancelado.', error);
      return false;
    }
  }
  revalidatePath(routes.meeting(id));
  return true;
}
