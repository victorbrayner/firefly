'use server';

import { unstable_rethrow } from 'next/navigation';
import { MeetingSchema, type BookSession } from 'contracts';
import { ApiError, request } from '@/shared/api';

/* `taken`: outra pessoa ficou com o horário. `failed`: vale tentar de novo. */
export type BookResult = 'booked' | 'taken' | 'failed';

export async function bookSessionAction(session: BookSession): Promise<BookResult> {
  try {
    await request('/meetings', MeetingSchema, { method: 'POST', body: JSON.stringify(session) });
    return 'booked';
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status === 409) return 'taken';
    console.error('A mentoria não foi marcada.', error);
    return 'failed';
  }
}
