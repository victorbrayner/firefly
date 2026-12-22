import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorAgendaPage } from '@/_pages/mentor-agenda';

export default mentorOnly(MentorAgendaPage);
export const metadata: Metadata = { title: 'Agenda' };
