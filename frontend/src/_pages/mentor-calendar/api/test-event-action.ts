'use server';

import { revalidatePath } from 'next/cache';
import { CalendarEventSchema, type CalendarEvent } from 'contracts';
import { z } from 'zod';
import { mentorRequest } from '@/entities/mentor-session';
import { routes } from '@/shared/config';
import { calendarProblem } from './problem';

export type TestState = { event: CalendarEvent | null; message?: string; error?: string };

const HOUR = 3_600_000;
const later = (time: string) => new Date(Date.parse(time) + HOUR).toISOString();

export async function testEventAction(
  { event }: TestState,
  step: 'create' | 'move' | 'remove'
): Promise<TestState> {
  try {
    const next = await run(event, step);
    revalidatePath(routes.mentorCalendar);
    return next;
  } catch (error) {
    return { event, error: calendarProblem(error) };
  }
}

async function run(event: CalendarEvent | null, step: string): Promise<TestState> {
  if (!event || step === 'create') {
    const created = await mentorRequest('/calendar/test', CalendarEventSchema, { method: 'POST' });
    return { event: created, message: 'Encontro de teste criado.' };
  }
  const path = `/calendar/test/${encodeURIComponent(event.id)}`;
  if (step === 'move') {
    const moved = { ...event, start: later(event.start), end: later(event.end) };
    await mentorRequest(path, z.undefined(), {
      method: 'PATCH',
      body: JSON.stringify({ start: moved.start }),
    });
    return { event: moved, message: 'Encontro mudado para 1 hora depois.' };
  }
  await mentorRequest(path, z.undefined(), { method: 'DELETE' });
  return { event: null, message: 'Encontro de teste apagado.' };
}
