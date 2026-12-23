'use client';

import { useSyncExternalStore } from 'react';
import {
  priceOf,
  refuseFree,
  RULES,
  scheduleActions,
  type Answers,
  type FreeRefusal,
  type Kind,
  type NewMeeting,
  type Service,
} from '@/entities/schedule';

export type Choice = { start: number; kind: Kind };
export type KindFilter = 'all' | 'free' | 'premium';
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
  filter: KindFilter;
  // Mostra horários grátis só a partir desta data.
  freeFrom: number;
  form: BookingForm;
  hold: Hold | null;
  refusal: FreeRefusal | null;
  // Já virou encontro: o próximo agendamento começa do zero.
  done: boolean;
};

const empty: Draft = {
  service: 'mentoria',
  hours: 1,
  slot: null,
  sessionId: null,
  filter: 'all',
  freeFrom: 0,
  form: {},
  hold: null,
  refusal: null,
  done: false,
};

/* O que a pessoa escolheu e escreveu, entre as telas do agendamento. */
let draft = empty;
const listeners = new Set<() => void>();
const set = (change: Partial<Draft>) => {
  draft = { ...draft, ...change };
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

export type SubmitResult =
  { next: 'done'; meetingId: number } | { next: 'pix' } | { next: 'refused' };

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
  setFilter: (filter: KindFilter) =>
    set({
      filter,
      slot: filter === 'all' || draft.slot?.kind === filter ? draft.slot : null,
    }),
  write: (field: keyof BookingForm, value: string) =>
    set({ form: { ...draft.form, [field]: value } }),

  /* Mentoria: quem confirma é a API. */
  sessionId(): string {
    const id = draft.sessionId ?? crypto.randomUUID();
    set({ sessionId: id });
    return id;
  },
  finish: () => set({ done: true }),

  /* Aula: ainda de demonstração. */
  submit(): SubmitResult | null {
    const { form, service, slot } = draft;
    if (!slot) return null;
    const schedule = scheduleActions.read();
    const { name = '', email = '', ...answers } = form;
    const minutes = minutesOf(draft);
    const refusal =
      slot.kind === 'free' ? refuseFree({ ...schedule, now: Date.now() }, email, slot.start) : null;
    if (refusal) {
      set({ refusal });
      return { next: 'refused' };
    }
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
  lookFor: (filter: 'free' | 'premium', freeFrom = 0) => set({ slot: null, filter, freeFrom }),
};
