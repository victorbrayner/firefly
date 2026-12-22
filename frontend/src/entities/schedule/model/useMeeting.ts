'use client';

import { useEffect } from 'react';
import { routes } from '@/shared/config';
import { useRedirect } from '@/shared/lib';
import { scheduleActions, useSchedule } from './store';

/* Encontro aberto por um link do e-mail, que identifica a pessoa. Nulo enquanto carrega ou
   quando não existe; neste caso, volta para a página inicial. */
export function useMeeting(id: number) {
  const schedule = useSchedule();
  const meeting = schedule?.meetings.find((m) => m.id === id);
  useRedirect(Boolean(schedule) && !meeting, routes.home);
  const email = meeting?.email;
  useEffect(() => {
    if (email) scheduleActions.recognize(email);
  }, [email]);
  return schedule && meeting ? { schedule, meeting } : null;
}
