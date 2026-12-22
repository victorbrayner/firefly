'use server';

import { redirect } from 'next/navigation';
import { closeSession } from '@/entities/mentor-session';
import { routes } from '@/shared/config';

export async function signOutAction(): Promise<void> {
  await closeSession();
  redirect(routes.mentorLogin);
}
