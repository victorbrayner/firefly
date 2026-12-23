import { loadAgenda } from '../api/load-agenda';
import { MentorAgenda } from './MentorAgenda';

export async function MentorAgendaPage() {
  return <MentorAgenda {...await loadAgenda()} />;
}
