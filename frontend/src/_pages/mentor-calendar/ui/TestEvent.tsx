'use client';

import { startTransition, useActionState } from 'react';
import { Button, Facts, FieldError, Panel, Row } from 'design-system';
import { formatDay, formatTime } from '@/shared/lib';
import { testEventAction } from '../api/test-event-action';

export function TestEvent() {
  const [{ event, message, error }, act, pending] = useActionState(testEventAction, {
    event: null,
  });
  const button = (step: Parameters<typeof act>[0], label: string) => (
    <Button
      variant={step === 'create' ? 'primary' : step === 'remove' ? 'danger' : 'secondary'}
      disabled={pending}
      onClick={() => startTransition(() => act(step))}
    >
      {label}
    </Button>
  );
  return (
    <Panel roomy>
      <h2>Encontro de teste</h2>
      {event ? (
        <Facts
          items={[
            { label: 'Quando', value: formatDay(Date.parse(event.start)) },
            { label: 'Hora', value: formatTime(Date.parse(event.start)) },
            {
              label: 'Google Meet',
              value: event.meetLink ? (
                <a href={event.meetLink} target="_blank" rel="noopener">
                  Abrir a sala
                </a>
              ) : (
                'O Google ainda não criou a sala.'
              ),
            },
          ]}
        />
      ) : (
        <p>
          Cria um evento de 30 minutos amanhã, na sua agenda, com uma sala do Meet. Ninguém é
          convidado.
        </p>
      )}
      <div role="status">{pending ? 'Falando com o Google…' : message}</div>
      {error && !pending && <FieldError role="alert">{error}</FieldError>}
      <Row>
        {event ? (
          <>
            {button('move', 'Mudar para 1 hora depois')}
            {button('remove', 'Apagar')}
          </>
        ) : (
          button('create', 'Criar encontro de teste')
        )}
      </Row>
    </Panel>
  );
}
