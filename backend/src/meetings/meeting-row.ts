import { HttpException } from '@nestjs/common';
import {
  SessionAnswersSchema,
  type BookRefusal,
  type ChangeRefusal,
  type Meeting,
} from 'contracts';
import type { BookedSession } from '../emails/booked-emails';
import type { PrismaService } from '../prisma/prisma.service';
import { eventText } from './event-text';

export type MeetingRow = NonNullable<
  Awaited<ReturnType<PrismaService['meeting']['findUniqueOrThrow']>>
>;

/* O que o aluno vê. */
export const toMeeting = (row: MeetingRow): Meeting => ({
  id: row.id,
  start: row.start.toISOString(),
  end: row.end.toISOString(),
  meetLink: row.meetLink,
  emailed: row.emailedAt !== null,
  moved: row.revision > 0,
  canceled: row.canceledAt !== null,
});

/* O que os e-mails e a agenda do mentor precisam. */
export function toSession(row: MeetingRow): BookedSession & { description: string } {
  const answers = SessionAnswersSchema.parse(row.answers);
  return { ...row, answers, ...eventText({ ...row, answers }) };
}

export const refused = (refusal: BookRefusal | ChangeRefusal) =>
  new HttpException(refusal, ['tooManyAttempts', 'dayLimit'].includes(refusal.reason) ? 429 : 409);
