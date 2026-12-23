import { redirect, unstable_rethrow } from 'next/navigation';
import { MeetingSchema, type Meeting } from 'contracts';
import { ApiError, request } from '@/shared/api';
import { routes } from '@/shared/config';

/* Nulo quando a API não responde. Um encontro que não existe leva ao início. */
export async function findMeeting(id: string): Promise<Meeting | null> {
  try {
    return await request(`/meetings/${encodeURIComponent(id)}`, MeetingSchema);
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ApiError && error.status < 500) redirect(routes.home);
    console.error('O encontro não carregou.', error);
    return null;
  }
}
