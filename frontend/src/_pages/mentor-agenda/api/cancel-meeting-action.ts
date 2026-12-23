'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { AgendaCancelSchema, type AgendaCancel } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* Nulo quando nada foi cancelado. */
export async function cancelMeetingAction(id: string): Promise<AgendaCancel | null> {
  try {
    const path = `/agenda/${encodeURIComponent(id)}`;
    const result = await mentorRequest(path, AgendaCancelSchema, { method: 'DELETE' });
    revalidatePath(routes.mentor);
    return result;
  } catch (error) {
    unstable_rethrow(error);
    console.error('O encontro não foi cancelado.', error);
    return null;
  }
}
