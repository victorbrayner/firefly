'use server';

import { headers } from 'next/headers';
import { unstable_rethrow } from 'next/navigation';
import { BookRefusalSchema, MeetingSchema, type BookRefusal, type BookSession } from 'contracts';
import { ApiError, request } from '@/shared/api';

/* Nulo quando a mentoria foi marcada. `failed`: vale tentar de novo. */
export type BookProblem = BookRefusal | { reason: 'failed' };

export async function bookSessionAction(session: BookSession): Promise<BookProblem | null> {
  try {
    const ip = await studentIp();
    await request('/meetings', MeetingSchema, {
      method: 'POST',
      body: JSON.stringify(session),
      headers: ip ? { 'x-student-ip': ip } : {},
    });
    return null;
  } catch (error) {
    unstable_rethrow(error);
    const refusal = error instanceof ApiError && readRefusal(error);
    if (refusal) return refusal;
    console.error('A mentoria não foi marcada.', error);
    return { reason: 'failed' };
  }
}

/* No Netlify, o primeiro cabeçalho é escrito por ele e não dá para forjar. */
async function studentIp(): Promise<string | undefined> {
  const list = await headers();
  return list.get('x-nf-client-connection-ip') ?? list.get('x-forwarded-for')?.split(',')[0].trim();
}

function readRefusal({ status, body }: ApiError): BookRefusal | null {
  if (status !== 409 && status !== 429) return null;
  try {
    return BookRefusalSchema.parse(JSON.parse(body));
  } catch {
    return null;
  }
}
