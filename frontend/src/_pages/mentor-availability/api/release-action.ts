'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ReleasedMonthsSchema } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* Devolve os meses liberados, ou nulo se nada mudou. */
export async function releaseAction(month: string): Promise<string[] | null> {
  try {
    const released = await mentorRequest('/releases', ReleasedMonthsSchema, {
      method: 'POST',
      body: JSON.stringify({ month }),
    });
    revalidatePath(routes.mentorHours);
    return released;
  } catch (error) {
    unstable_rethrow(error);
    console.error('O mês não foi liberado.', error);
    return null;
  }
}
