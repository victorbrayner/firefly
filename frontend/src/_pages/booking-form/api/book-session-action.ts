'use server';

import { unstable_rethrow } from 'next/navigation';
import { BookRefusalSchema, MeetingSchema, type BookRefusal, type BookSession } from 'contracts';
import { studentIpHeader } from '@/entities/student-meeting';
import { readRefusal, request } from '@/shared/api';

/* Nulo quando a mentoria foi marcada. `failed`: vale tentar de novo. */
export type BookProblem = BookRefusal | { reason: 'failed' };

export async function bookSessionAction(session: BookSession): Promise<BookProblem | null> {
  try {
    await request('/meetings', MeetingSchema, {
      method: 'POST',
      body: JSON.stringify(session),
      headers: await studentIpHeader(),
    });
    return null;
  } catch (error) {
    unstable_rethrow(error);
    const refusal = readRefusal(error, BookRefusalSchema);
    if (refusal) return refusal;
    console.error('A mentoria não foi marcada.', error);
    return { reason: 'failed' };
  }
}
