import { AgendaSchema, type Agenda, type AttendanceList } from 'contracts';
import { loadAttendance } from '@/entities/attendance';
import { mentorRequest } from '@/entities/mentor-session';

export type AgendaView = { agenda: Agenda; attendance: AttendanceList; now: number };

/* Os encontros por vir e os passados, com o instante da leitura, de onde saem "Hoje" e "Agora". */
export async function loadAgenda(): Promise<AgendaView> {
  const [agenda, attendance] = await Promise.all([
    mentorRequest('/agenda', AgendaSchema),
    loadAttendance(),
  ]);
  return { agenda, attendance, now: Date.now() };
}
