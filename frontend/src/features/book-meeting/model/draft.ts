'use client';

import { useSyncExternalStore } from 'react';
import type { BookRefusal } from 'contracts';
import {
  priceOf,
  RULES,
  scheduleActions,
  type Answers,
  type Kind,
  type NewMeeting,
  type Service,
} from '@/entities/schedule';

export type Choice = { start: number; kind: Kind };
/* Recusas que dependem de quem pede, não do horário. */
export type PersonRefusal = Extract<
  BookRefusal,
  { reason: 'alreadyBooked' | 'tooSoon' | 'paused' }
>;
export type BookingForm = { name?: string; email?: string } & Answers;
/* Horário reservado enquanto o Pix não chega. */
export type Hold = {
  meeting: NewMeeting;
  expires: number;
  status: 'waiting' | 'expired' | 'paid';
};

type Draft = {
  service: Service;
  hours: number;
  slot: Choice | null;
  // Id do pedido para este horário: repetir o envio não marca duas vezes.
  sessionId: string | null;
  // Mostra horários grátis só a partir desta data.
  freeFrom: number;
  form: BookingForm;
  hold: Hold | null;
  refusal: PersonRefusal | null;
  // Já virou encontro: o próximo agendamento começa do zero.
  done: boolean;
};

const empty: Draft = {
  service: 'mentoria',
  hours: 1,
  slot: null,
  sessionId: null,
  freeFrom: 0,
  form: {},
  hold: null,
  refusal: null,
  done: false,
};

/* Uma cópia fica na aba, para recarregar a página não apagar nada; some quando a aba fecha ou o
   encontro é marcado. A reserva do Pix e a recusa não entram: dependem do momento. */
const STORAGE_KEY = 'firefly.draft.v1';

function load(): Draft {
  if (typeof window === 'undefined') return empty;
  try {
    return { ...empty, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') };
  } catch {
    return empty;
  }
}
function save({ service, hours, slot, sessionId, freeFrom, form, done }: Draft) {
  try {
    if (done || (!slot && !Object.keys(form).length)) sessionStorage.removeItem(STORAGE_KEY);
    else
      sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ service, hours, slot, sessionId, freeFrom, form })
      );
  } catch {
    // Navegador sem armazenamento: o agendamento segue só na memória.
  }
}

/* O que a pessoa escolheu e escreveu, entre as telas do agendamento. */
let draft = load();
const listeners = new Set<() => void>();
const set = (change: Partial<Draft>) => {
  draft = { ...draft, ...change };
  save(draft);
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const useDraft = () =>
  useSyncExternalStore(
    subscribe,
    () => draft,
    () => empty
  );

export const minutesOf = ({ service, hours }: Pick<Draft, 'service' | 'hours'>) =>
  service === 'aula' ? hours * 60 : 30;

export type SubmitResult = { next: 'done'; meetingId: number } | { next: 'pix' };

const confirm = (meeting: NewMeeting) => {
  const meetingId = scheduleActions.book(meeting);
  set({ done: true, hold: null });
  return meetingId;
};

export const bookingActions = {
  /* Página inicial: nada escolhido ainda; o que foi escrito continua. */
  restart: () => set({ ...empty, service: draft.service, form: draft.done ? {} : draft.form }),
  /* Entrada na escolha de horário. */
  start(service: Service) {
    if (draft.done || draft.service !== service)
      set({ ...empty, service, form: draft.done ? {} : draft.form });
    else if (draft.hold) set({ hold: null });
  },
  quick: (service: Service, slot: Choice) => {
    bookingActions.start(service);
    set({ slot, sessionId: null, hours: 1 });
  },
  choose: (slot: Choice | null) => set({ slot, sessionId: null }),
  setHours: (hours: number) => set({ hours, slot: null }),
  write: (field: keyof BookingForm, value: string) =>
    set({ form: { ...draft.form, [field]: value } }),

  /* Mentoria: quem confirma é a API. */
  sessionId(): string {
    const id = draft.sessionId ?? crypto.randomUUID();
    set({ sessionId: id });
    return id;
  },
  finish: () => set({ done: true }),
  refuse: (refusal: PersonRefusal) => set({ refusal }),

  /* Aula: ainda de demonstração. */
  submit(): SubmitResult | null {
    const { form, service, slot } = draft;
    if (!slot) return null;
    const schedule = scheduleActions.read();
    const { name = '', email = '', ...answers } = form;
    const minutes = minutesOf(draft);
    const meeting: NewMeeting = {
      service,
      kind: slot.kind,
      start: slot.start,
      minutes,
      price: priceOf(schedule.prices, slot.kind, minutes),
      name: name.trim(),
      email: email.trim(),
      answers,
    };
    if (!meeting.price) return { next: 'done', meetingId: confirm(meeting) };
    set({ hold: { meeting, expires: Date.now() + RULES.pixHold, status: 'waiting' } });
    return { next: 'pix' };
  },

  /* Pix */
  expireHold: () => draft.hold && set({ hold: { ...draft.hold, status: 'expired' } }),
  retryHold: () =>
    draft.hold &&
    set({ hold: { ...draft.hold, status: 'waiting', expires: Date.now() + RULES.pixHold } }),
  payHold: () => draft.hold && set({ hold: { ...draft.hold, status: 'paid' } }),
  confirmHold: () => (draft.hold ? confirm(draft.hold.meeting) : null),
  /* Solta a reserva; os dados escritos continuam. */
  releaseHold: () => set({ hold: null }),

  /* Depois de uma recusa */
  lookFrom: (freeFrom: number) => set({ slot: null, freeFrom }),
};
