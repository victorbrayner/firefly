import { Card } from 'design-system';
import { NoteForm } from '@/components/NoteForm';
import { NoteList } from '@/components/NoteList';
import { api } from '@/lib/api';

// Os dados vêm do backend a cada request; não há o que pré-renderizar no build.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const notes = await api.listNotes();

  return (
    <main>
      <Card>
        <h1>Notas</h1>
        <p>Exemplo de ponta a ponta: contracts → backend (NestJS + Prisma) → frontend.</p>
        <NoteForm />
        <NoteList notes={notes} />
      </Card>
    </main>
  );
}
