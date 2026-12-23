import { BookSessionSchema, type BookSession } from 'contracts';
import type { BookingForm } from '@/features/book-meeting';

/* O formulário já conferido, no formato da API. */
export const sessionOf = (id: string, start: number, form: BookingForm): BookSession =>
  BookSessionSchema.parse({
    id,
    start: new Date(start).toISOString(),
    name: form.name,
    email: form.email,
    answers: {
      stage: form.stage,
      firstTime: form.firstTime === 'Sim',
      source: form.source,
      motivation: form.motivation?.trim() || undefined,
    },
  });
