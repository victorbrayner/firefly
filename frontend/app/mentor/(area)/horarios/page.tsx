import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorAvailabilityPage } from '@/_pages/mentor-availability';

export default mentorOnly(MentorAvailabilityPage);
export const metadata: Metadata = { title: 'Horários' };
