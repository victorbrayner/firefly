'use client';

import { useActionState } from 'react';
import { Button, Input } from 'design-system';
import { createNoteAction, type CreateNoteState } from '@/app/actions';

const initialState: CreateNoteState = { error: null };

export function NoteForm() {
  const [state, formAction, pending] = useActionState(createNoteAction, initialState);

  return (
    <form action={formAction} aria-label="Nova nota">
      <label htmlFor="note-title">Título</label>
      <Input id="note-title" name="title" required maxLength={200} />
      <Button type="submit" disabled={pending}>
        {pending ? 'Salvando...' : 'Adicionar'}
      </Button>
      {state.error && <p role="alert">{state.error}</p>}
    </form>
  );
}
