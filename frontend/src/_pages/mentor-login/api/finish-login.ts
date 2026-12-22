import type { NextRequest } from 'next/server';
import { redirect } from 'next/navigation';
import { LoginResultSchema } from 'contracts';
import { openSession } from '@/entities/mentor-session';
import { request } from '@/shared/api';
import { routes } from '@/shared/config';
import type { Problem } from '../model/problems';
import { takeAttempt } from './attempt';

/* Volta do Google: confere a tentativa e abre a sessão. */
export async function finishLogin({ nextUrl }: NextRequest): Promise<never> {
  const problem = await settle(nextUrl.searchParams);
  redirect(problem ? `${routes.mentorLogin}?erro=${problem}` : routes.mentor);
}

async function settle(query: URLSearchParams): Promise<Problem | null> {
  const attempt = await takeAttempt();
  if (!attempt || query.get('state') !== attempt.state) return 'expirado';
  const code = query.get('code');
  if (!code) return query.get('error') === 'access_denied' ? 'cancelado' : 'falha';
  try {
    const result = await request('/auth/google/finish', LoginResultSchema, {
      method: 'POST',
      body: JSON.stringify({ code, nonce: attempt.nonce }),
    });
    if (result.status === 'refused') return result.reason === 'wrongAccount' ? 'conta' : 'agenda';
    await openSession(result.token, result.expiresAt);
    return null;
  } catch (error) {
    console.error('O login não terminou.', error);
    return 'falha';
  }
}
