'use client';

import { useSyncExternalStore } from 'react';
import { addBlock, type Block } from './blocks';
import { demoState } from './demo';
import type { Meeting, NewMeeting, Prices } from './meeting';
import { RULES } from './rules';
import { freeNoShows, normalizeEmail } from './student';
import type { Range, Week } from './week';

/* Estado da agenda, em memória, com dados de demonstração (ver demo.ts). As telas leem com
   useSchedule e mudam só por scheduleActions: é aqui que a API vai entrar. */
export type ScheduleState = {
  now: number;
  prices: Prices;
  week: Week;
  blocks: Block[];
  meetings: Meeting[];
  // E-mail e número de faltas já perdoadas.
  released: Record<string, number>;
  // Presenças marcadas nesta visita, que ainda dá para desfazer.
  marked: number[];
  /* Pessoa reconhecida: agendou neste aparelho ou chegou pelo link do e-mail. Digitar um e-mail
     não basta, senão qualquer um veria a agenda dos outros. */
  me: string | null;
};

let state: ScheduleState | null = null;
const listeners = new Set<() => void>();
let clock: ReturnType<typeof setInterval> | undefined;

const read = () => (state ??= demoState(Date.now()));
const update = (change: (current: ScheduleState) => Partial<ScheduleState>) => {
  const current = read();
  state = { ...current, now: Date.now(), ...change(current) };
  listeners.forEach((listener) => listener());
};

function subscribe(listener: () => void) {
  if (!listeners.size) clock = setInterval(() => update(() => ({})), 30_000);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) clearInterval(clock);
  };
}

/* Nulo no servidor e na primeira pintura: a página aparece sem esperar pela agenda. */
export const useSchedule = () => useSyncExternalStore(subscribe, read, () => null);

const patchMeeting =
  (id: number, patch: Partial<Meeting>) =>
  ({ meetings }: ScheduleState) => ({
    meetings: meetings.map((meeting) => (meeting.id === id ? { ...meeting, ...patch } : meeting)),
  });

export const scheduleActions = {
  read,
  reset: () => update(() => demoState(Date.now())),

  book(meeting: NewMeeting): number {
    const id = Math.max(0, ...read().meetings.map((m) => m.id)) + 1;
    update(({ meetings }) => ({
      meetings: [...meetings, { ...meeting, id, status: 'confirmed' }],
      me: meeting.email,
    }));
    return id;
  },
  move: (id: number, start: number) => update(patchMeeting(id, { start, moved: true })),
  cancel: (id: number, by: 'student' | 'mentor') =>
    update((current) => {
      const meeting = current.meetings.find((m) => m.id === id);
      if (!meeting) return {};
      return patchMeeting(id, {
        status: by === 'mentor' ? 'canceledByMentor' : 'canceled',
        refunded: refundsOnCancel(meeting, by, current.now),
      })(current);
    }),

  recognize: (email: string | null) => {
    if (read().me !== email) update(() => ({ me: email }));
  },

  markAttendance: (id: number, status: 'attended' | 'noshow') =>
    update((current) => ({
      ...patchMeeting(id, { status })(current),
      marked: [...new Set([...current.marked, id])],
    })),
  undoAttendance: (id: number) =>
    update((current) => ({
      ...patchMeeting(id, { status: 'confirmed' })(current),
      marked: current.marked.filter((other) => other !== id),
    })),
  releaseStudent: (email: string) =>
    update(({ meetings, released }) => ({
      released: { ...released, [normalizeEmail(email)]: freeNoShows(meetings, email) },
    })),

  setRanges: (weekday: number, ranges: Range[]) =>
    update(({ week }) => ({ week: { ...week, [weekday]: ranges } })),
  block: (block: Block) => update(({ blocks }) => ({ blocks: addBlock(blocks, block) })),
  unblock: (block: Block) =>
    update(({ blocks }) => ({ blocks: blocks.filter((other) => other !== block) })),
  setPrices: (prices: Prices) => update(() => ({ prices })),
};

export const refundsOnCancel = (meeting: Meeting, by: 'student' | 'mentor', now: number) =>
  meeting.price > 0 && (by === 'mentor' || meeting.start - now >= RULES.changeLimit);
