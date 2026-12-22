import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorStudentsPage } from '@/_pages/mentor-students';

export default mentorOnly(MentorStudentsPage);
export const metadata: Metadata = { title: 'Alunos' };
