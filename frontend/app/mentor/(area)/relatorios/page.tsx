import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorReportsPage } from '@/_pages/mentor-reports';

export default mentorOnly(MentorReportsPage);
export const metadata: Metadata = { title: 'Relatórios' };
