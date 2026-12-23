'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ChangeRefusalSchema, MeetingSchema, type ChangeRefusal } from 'contracts';
import { studentIpHeader } from '@/entities/student-meeting';
import { readRefusal, request } from '@/shared/api';
import { routes } from '@/shared/config';

/* Nulo quando o horário mudou. `failed`: vale tentar de novo. */
export type MoveProblem = ChangeRefusal | { reason: 'failed' };

export async function moveSessionAction(id: string, start: string): Promise<MoveProblem | null> {
  try {
    await request(`/meetings/${encodeURIComponent(id)}`, MeetingSchema, {
      method: 'PATCH',
      body: JSON.stringify({ start }),
      headers: await studentIpHeader(),
    });
    return null;
  } catch (error) {
    unstable_rethrow(error);
    const refusal = readRefusal(error, ChangeRefusalSchema);
    // Busca os horários de novo: a lista que a pessoa vê ficou velha.
    if (refusal?.reason === 'taken') revalidatePath(routes.meetingMove(id));
    if (refusal) return refusal;
    console.error('O horário não mudou.', error);
    return { reason: 'failed' };
  }
}
