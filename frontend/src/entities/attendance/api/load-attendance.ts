import { cache } from 'react';
import { AttendanceListSchema } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session/@x/attendance';

/* O menu e a Agenda mostram os mesmos dados: uma consulta por página. */
export const loadAttendance = cache(() => mentorRequest('/attendance', AttendanceListSchema));
