import { z } from 'zod';
import { AgendaMeetingSchema } from './agenda';
import { StudentEmailSchema } from './meetings';

// Por quantos dias uma presença marcada continua à vista do mentor, para desfazer.
export const UNDO_ATTENDANCE_DAYS = 7;

export const AttendanceSchema = z.enum(['attended', 'noshow']);

// Encontro que já terminou.
export const PastMeetingSchema = AgendaMeetingSchema.pick({
  id: true,
  start: true,
  end: true,
  name: true,
  email: true,
}).extend({
  // Nula enquanto o mentor não marca.
  attendance: AttendanceSchema.nullable(),
});

export const PausedStudentSchema = z.object({
  email: z.string(),
  name: z.string(),
  // Início de cada encontro em que faltou, do mais antigo ao mais recente.
  missed: z.array(z.iso.datetime()),
});

// Os encontros vêm do mais recente ao mais antigo: todos os que falta marcar e os marcados
// nos últimos dias.
export const AttendanceListSchema = z.object({
  meetings: z.array(PastMeetingSchema),
  paused: z.array(PausedStudentSchema),
});

// Nula desfaz.
export const MarkAttendanceSchema = z.object({ attendance: AttendanceSchema.nullable() });

// Se o aluno está em pausa depois da marcação.
export const MarkResultSchema = z.object({ paused: z.boolean() });

export const ReleaseStudentSchema = z.object({ email: StudentEmailSchema });

export type Attendance = z.infer<typeof AttendanceSchema>;
export type PastMeeting = z.infer<typeof PastMeetingSchema>;
export type PausedStudent = z.infer<typeof PausedStudentSchema>;
export type AttendanceList = z.infer<typeof AttendanceListSchema>;
export type MarkAttendance = z.infer<typeof MarkAttendanceSchema>;
export type MarkResult = z.infer<typeof MarkResultSchema>;
export type ReleaseStudent = z.infer<typeof ReleaseStudentSchema>;
