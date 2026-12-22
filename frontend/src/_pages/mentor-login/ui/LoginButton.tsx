'use client';

import { useFormStatus } from 'react-dom';
import { Button } from 'design-system';

export function LoginButton() {
  const { pending } = useFormStatus();
  return (
    <Button variant="primary" type="submit" disabled={pending}>
      {pending ? 'Abrindo o Google…' : 'Entrar com o Google'}
    </Button>
  );
}
