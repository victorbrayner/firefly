import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorCalendarPage } from '@/_pages/mentor-calendar';

export default mentorOnly(MentorCalendarPage);
export const metadata: Metadata = { title: 'Google Agenda' };
