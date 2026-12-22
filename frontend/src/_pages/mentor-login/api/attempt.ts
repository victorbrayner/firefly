import { cookies } from 'next/headers';
import { z } from 'zod';
import { routes } from '@/shared/config';

// Prova de que a volta do Google é da tentativa que começou neste navegador.
const COOKIE = 'mentor_login';
const PATH = routes.mentorLogin;
const AttemptSchema = z.object({ state: z.string(), nonce: z.string() });
type Attempt = z.infer<typeof AttemptSchema>;

export async function saveAttempt({ state, nonce }: Attempt): Promise<void> {
  (await cookies()).set(COOKIE, JSON.stringify({ state, nonce }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: PATH,
    maxAge: 600,
  });
}

/* Cada tentativa só serve uma vez. */
export async function takeAttempt(): Promise<Attempt | null> {
  const store = await cookies();
  const value = store.get(COOKIE)?.value;
  store.delete({ name: COOKIE, path: PATH });
  try {
    return AttemptSchema.parse(JSON.parse(value ?? ''));
  } catch {
    return null;
  }
}
