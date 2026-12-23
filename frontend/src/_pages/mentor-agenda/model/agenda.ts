import type { AgendaMeeting } from 'contracts';
import { calendar } from '@/shared/lib';

const { DAY, startOfDay } = calendar;

export function timeAway(start: number, now: number): string {
  if (start <= now) return 'Agora';
  const days = Math.round((startOfDay(start) - startOfDay(now)) / DAY);
  return days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : `Daqui a ${days} dias`;
}

export type AgendaDay = { day: number; meetings: AgendaMeeting[] };

/* Os encontros já vêm em ordem. */
export function groupByDay(meetings: AgendaMeeting[]): AgendaDay[] {
  const days: AgendaDay[] = [];
  for (const meeting of meetings) {
    const day = startOfDay(Date.parse(meeting.start));
    const last = days.at(-1);
    if (last?.day === day) last.meetings.push(meeting);
    else days.push({ day, meetings: [meeting] });
  }
  return days;
}
