'use client';

import { Button, Panel } from 'design-system';
import { PageTitle } from '@/shared/ui';

/* Aparece no lugar da página quando o servidor não responde. O menu continua. */
export function MentorError({ retry }: { retry: () => void }) {
  return (
    <Panel roomy>
      <PageTitle>Não foi possível abrir esta página</PageTitle>
      <p>O servidor não respondeu. Espere alguns segundos e tente de novo.</p>
      <Button variant="primary" onClick={() => retry()}>
        Tentar de novo
      </Button>
    </Panel>
  );
}
