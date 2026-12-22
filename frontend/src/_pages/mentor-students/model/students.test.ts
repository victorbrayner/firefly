import type { Meeting, ScheduleState } from '@/entities/schedule';
import { listStudents } from './students';

const meeting = (patch: Partial<Meeting>) =>
  ({ name: 'Ana', email: 'ana@example.com', status: 'attended', price: 0, ...patch }) as Meeting;

it('groups by e-mail, newest first, without counting refunds', () => {
  const [ana, bia] = listStudents({
    released: {},
    meetings: [
      meeting({ name: 'Bia', email: 'bia@example.com' }),
      meeting({ start: 1, price: 35 }),
      meeting({ start: 2, email: 'ANA@example.com', name: 'Ana Souza', status: 'noshow' }),
      meeting({ start: 0, price: 70, status: 'canceled', refunded: true }),
    ],
  } as unknown as ScheduleState);
  expect(ana).toMatchObject({ name: 'Ana Souza', attended: 1, missed: 1, paid: 35 });
  expect(ana.meetings.map(({ start }) => start)).toEqual([2, 1, 0]);
  expect(bia.name).toBe('Bia');
});
