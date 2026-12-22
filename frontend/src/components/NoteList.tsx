import type { Note } from 'contracts';

type NoteListProps = { notes: Note[] };

export function NoteList({ notes }: NoteListProps) {
  if (notes.length === 0) {
    return <p>Nenhuma nota ainda.</p>;
  }

  return (
    <ul aria-label="Notas">
      {notes.map((note) => (
        <li key={note.id}>{note.title}</li>
      ))}
    </ul>
  );
}
