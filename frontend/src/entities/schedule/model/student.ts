import { calendar } from '@/shared/lib';
import type { Meeting } from './meeting';
import { RULES } from './rules';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

type Records = { now: number; meetings: Meeting[]; released: Record<string, number> };

export const meetingsOf = (meetings: Meeting[], email: string) =>
  meetings.filter((meeting) => normalizeEmail(meeting.email) === normalizeEmail(email));

export const upcomingOf = ({ now, meetings }: Records, email: string) =>
  meetingsOf(meetings, email)
    .filter(({ status, start }) => status === 'confirmed' && start > now)
    .sort((a, b) => a.start - b.start);

export const freeNoShows = (meetings: Meeting[], email: string) =>
  meetingsOf(meetings, email).filter(({ kind, status }) => kind === 'free' && status === 'noshow')
    .length;

/* Pausa: duas faltas em mentorias grátis, descontadas as que o mentor já perdoou. */
export const isPaused = ({ meetings, released }: Records, email: string) =>
  freeNoShows(meetings, email) - (released[normalizeEmail(email)] ?? 0) >= RULES.maxNoShows;

export type FreeRefusal =
  | { reason: 'paused' }
  | { reason: 'alreadyBooked'; meetingId: number }
  | { reason: 'tooSoon'; from: number };

/* Por que esta pessoa não pode ter uma mentoria grátis neste horário, se for o caso. */
export function refuseFree(records: Records, email: string, start: number): FreeRefusal | null {
  if (isPaused(records, email)) return { reason: 'paused' };
  const open = upcomingOf(records, email).find(({ kind }) => kind === 'free');
  if (open) return { reason: 'alreadyBooked', meetingId: open.id };
  const last = meetingsOf(records.meetings, email)
    .filter(({ kind, status }) => kind === 'free' && status === 'attended')
    .sort((a, b) => b.start - a.start)[0];
  const from = last ? calendar.startOfDay(last.start + RULES.freeEvery) : 0;
  return start < from ? { reason: 'tooSoon', from } : null;
}
