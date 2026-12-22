import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { MentorSessionSchema, type MentorSession } from 'contracts';
import { z } from 'zod';
import { ApiError, request } from '@/shared/api';
import { routes } from '@/shared/config';

// Só no servidor. O navegador guarda o token em um cookie que a página não lê;
// quem decide se ele vale é o backend.
const COOKIE = 'mentor_session';

const bearer = (token: string) => ({ headers: { authorization: `Bearer ${token}` } });

export async function openSession(token: string, expiresAt: string): Promise<void> {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: new Date(expiresAt),
  });
}

/* Sai deste navegador mesmo que o backend não responda. */
export async function closeSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  store.delete(COOKIE);
  if (!token) return;
  await request('/auth/session', z.undefined(), { method: 'DELETE', ...bearer(token) }).catch(
    (error: unknown) => console.error('A sessão não foi encerrada no backend.', error)
  );
}

/* Chamada ao backend em nome do mentor. Sem sessão válida, leva para o login. */
export async function mentorRequest<T extends z.ZodType>(
  path: string,
  schema: T,
  init?: RequestInit
): Promise<z.infer<T>> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) redirect(routes.mentorLogin);
  try {
    return await request(path, schema, { ...init, ...bearer(token) });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(routes.mentorLogin);
    throw error;
  }
}

/* Devolve o mentor ou leva para o login. Uma consulta por página, mesmo com várias chamadas. */
export const requireMentor = cache((): Promise<MentorSession> =>
  mentorRequest('/auth/session', MentorSessionSchema)
);
