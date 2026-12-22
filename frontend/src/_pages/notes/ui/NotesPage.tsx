import { Muted, Panel } from 'design-system';
import { PageTitle } from '@/shared/ui';
import { listNotes } from '../api/notes';
import { NoteForm } from './NoteForm';
import { NoteList } from './NoteList';

export async function NotesPage() {
  const notes = await listNotes();
  return (
    <main>
      <Panel>
        <PageTitle>Notas</PageTitle>
        <Muted>Exemplo de ponta a ponta: contracts → backend (NestJS + Prisma) → frontend.</Muted>
        <NoteForm />
        <NoteList notes={notes} />
      </Panel>
    </main>
  );
}
