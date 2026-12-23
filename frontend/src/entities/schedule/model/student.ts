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
