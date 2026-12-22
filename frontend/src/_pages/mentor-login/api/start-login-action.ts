'use server';

import { redirect } from 'next/navigation';
import { LoginStartSchema } from 'contracts';
import { request } from '@/shared/api';
import { routes } from '@/shared/config';
import { saveAttempt } from './attempt';

export async function startLoginAction(): Promise<void> {
  const login = await request('/auth/google/start', LoginStartSchema, { method: 'POST' }).catch(
    (error: unknown) => console.error('O login não começou.', error)
  );
  if (!login) redirect(`${routes.mentorLogin}?erro=falha`);
  await saveAttempt(login);
  redirect(login.url);
}
