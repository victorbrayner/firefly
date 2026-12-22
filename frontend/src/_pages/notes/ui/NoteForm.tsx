'use client';

import { useActionState } from 'react';
import { Button, TextField } from 'design-system';
import { createNoteAction, type CreateNoteState } from '../api/create-note-action';

const initialState: CreateNoteState = { error: null };

export function NoteForm() {
  const [state, formAction, pending] = useActionState(createNoteAction, initialState);

  return (
    <form action={formAction} aria-label="Nova nota">
      <TextField
        label="Título"
        name="title"
        required
        maxLength={200}
        error={state.error ?? undefined}
      />
      <Button type="submit" disabled={pending}>
        {pending ? 'Salvando...' : 'Adicionar'}
      </Button>
    </form>
  );
}
