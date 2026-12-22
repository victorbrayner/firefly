import type { ComponentType } from 'react';
import { requireMentor } from '@/entities/mentor-session';

/* Toda página do mentor passa por aqui. No layout não basta: o Next não o executa
   de novo quando a navegação é entre páginas da mesma área. */
export function mentorOnly<P extends object>(Page: ComponentType<P>) {
  return async function MentorOnly(props: P) {
    await requireMentor();
    return <Page {...props} />;
  };
}
