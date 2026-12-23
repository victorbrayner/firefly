import { AgendaSchema, type Agenda } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';

/* A agenda e o instante em que foi lida, de onde saem "Hoje" e "Agora". */
export const loadAgenda = async (): Promise<Agenda & { now: number }> => ({
  ...(await mentorRequest('/agenda', AgendaSchema)),
  now: Date.now(),
});
