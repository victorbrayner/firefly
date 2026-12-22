import {
  isPaused,
  meetingsOf,
  normalizeEmail,
  type Meeting,
  type ScheduleState,
} from '@/entities/schedule';

export type Student = {
  email: string;
  name: string;
  // Do mais recente para o mais antigo.
  meetings: Meeting[];
  attended: number;
  missed: number;
  paid: number;
  paused: boolean;
};

export function listStudents(schedule: ScheduleState): Student[] {
  const emails = [...new Set(schedule.meetings.map(({ email }) => normalizeEmail(email)))];
  return emails
    .map((email) => {
      const meetings = meetingsOf(schedule.meetings, email).sort((a, b) => b.start - a.start);
      const count = (status: Meeting['status']) =>
        meetings.filter((meeting) => meeting.status === status).length;
      return {
        email,
        name: meetings[0].name,
        meetings,
        attended: count('attended'),
        missed: count('noshow'),
        paid: meetings
          .filter(({ refunded }) => !refunded)
          .reduce((total, { price }) => total + price, 0),
        paused: isPaused(schedule, email),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
