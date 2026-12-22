'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import type { TimeRange } from 'contracts';
import { z } from 'zod';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* Devolve se o dia foi salvo. */
export async function saveDayAction(weekday: number, ranges: TimeRange[]): Promise<boolean> {
  try {
    await mentorRequest(`/availability/${Number(weekday)}`, z.undefined(), {
      method: 'PUT',
      body: JSON.stringify({ ranges }),
    });
  } catch (error) {
    unstable_rethrow(error);
    console.error('As faixas do dia não foram salvas.', error);
    return false;
  }
  revalidatePath(routes.mentorHours);
  return true;
}
