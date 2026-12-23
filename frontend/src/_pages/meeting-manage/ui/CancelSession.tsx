'use client';

import { useState, useTransition } from 'react';
import { Button, Dialog, FieldError } from 'design-system';
import { cancelSessionAction } from '../api/cancel-session-action';

export function CancelSession({ id, when }: { id: string; when: string }) {
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const [sending, startSending] = useTransition();
  const cancel = () => {
    setAsking(false);
    setFailed(false);
    startSending(async () => {
      // Sem internet, nem chega ao servidor.
      setFailed(!(await cancelSessionAction(id).catch(() => false)));
    });
  };
  return (
    <>
      <Button
        variant="danger"
        aria-disabled={sending}
        onClick={() => {
          if (!sending) setAsking(true);
        }}
      >
        {sending ? 'Cancelando…' : 'Cancelar encontro'}
      </Button>
      {failed && (
        <FieldError role="alert">
          Não foi possível cancelar. Espere alguns segundos e tente de novo.
        </FieldError>
      )}
      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Cancelar este encontro?"
        actions={
          <>
            <Button onClick={() => setAsking(false)}>Manter encontro</Button>
            <Button variant="danger" onClick={cancel}>
              Cancelar encontro
            </Button>
          </>
        }
      >
        {when}. O horário volta para a agenda.
      </Dialog>
    </>
  );
}
