'use server';

import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { MarkResultSchema, type Attendance, type MarkResult } from 'contracts';
import { z } from 'zod';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

/* A marcação muda também o número no menu, que fica no layout. */
const refresh = () => revalidatePath(routes.mentor, 'layout');

/* `attendance` nula desfaz. Devolve nulo quando nada mudou. */
export async function markAttendanceAction(
  id: string,
  attendance: Attendance | null
): Promise<MarkResult | null> {
  try {
    const result = await mentorRequest(`/attendance/${encodeURIComponent(id)}`, MarkResultSchema, {
      method: 'PUT',
      body: JSON.stringify({ attendance }),
    });
    refresh();
    return result;
  } catch (error) {
    unstable_rethrow(error);
    console.error('A presença não foi marcada.', error);
    return null;
  }
}

/* Falso quando o aluno continua em pausa. */
export async function releaseStudentAction(email: string): Promise<boolean> {
  try {
    await mentorRequest('/attendance/releases', z.undefined(), {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    refresh();
    return true;
  } catch (error) {
    unstable_rethrow(error);
    console.error('O aluno não foi liberado.', error);
    return false;
  }
}
