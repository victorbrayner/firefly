/* DADOS DE DEMONSTRAÇÃO. Existem só enquanto a API da agenda não existe: cada tarefa
   da etapa 1 troca um pedaço deste arquivo e de store.ts pelo backend. */
import { calendar } from '@/shared/lib';
import { priceOf, type Kind, type Meeting, type MeetingStatus, type NewMeeting } from './meeting';
import { findSlots } from './slots';
import type { ScheduleState } from './store';

const { addDays, MINUTE, startOfDay, toMinutes } = calendar;

type Person = Pick<NewMeeting, 'name' | 'email' | 'answers'>;
const PEOPLE = {
  ana: {
    name: 'Ana Souza',
    email: 'ana@example.com',
    answers: {
      stage: 'Em transição',
      firstTime: 'Sim',
      source: 'LinkedIn',
      motivation: 'Trabalho com logística e quero migrar para dados.',
    },
  },
  bruno: {
    name: 'Bruno Lima',
    email: 'bruno@example.com',
    answers: { stage: 'Estudante', firstTime: 'Não', source: 'Instagram' },
  },
  carla: {
    name: 'Carla Mendes',
    email: 'carla@example.com',
    answers: {
      stage: 'Júnior',
      firstTime: 'Não',
      source: 'Indicação de alguém',
      motivation: 'Quero me preparar para a próxima promoção.',
    },
  },
  diego: {
    name: 'Diego Rocha',
    email: 'diego@example.com',
    answers: { topic: 'Lógica de programação' },
  },
  elisa: {
    name: 'Elisa Prado',
    email: 'elisa@example.com',
    answers: { stage: 'Pleno ou mais', firstTime: 'Sim', source: 'YouTube' },
  },
} satisfies Record<string, Person>;

export function demoState(now: number): ScheduleState {
  const state: ScheduleState = {
    now,
    prices: { premium: 35, lesson: 70 },
    week: {
      0: [],
      1: [
        { start: '12:00', end: '14:00', kind: 'free' },
        { start: '19:00', end: '21:00', kind: 'premium' },
      ],
      2: [{ start: '18:00', end: '21:00', kind: 'premium' }],
      3: [
        { start: '12:00', end: '14:00', kind: 'free' },
        { start: '19:00', end: '21:00', kind: 'premium' },
      ],
      4: [{ start: '14:00', end: '17:00', kind: 'free' }],
      5: [{ start: '12:00', end: '13:30', kind: 'free' }],
      6: [{ start: '09:00', end: '13:00', kind: 'premium' }],
    },
    blocks: [],
    meetings: [],
    released: {},
    marked: [],
    me: null,
  };
  const add = (
    person: Person,
    kind: Kind,
    start: number,
    minutes: number,
    status: MeetingStatus = 'confirmed'
  ) => {
    const meeting: Meeting = {
      ...person,
      id: state.meetings.length + 1,
      service: kind === 'lesson' ? 'aula' : 'mentoria',
      kind,
      start,
      minutes,
      price: priceOf(state.prices, kind, minutes),
      status,
    };
    state.meetings.push(meeting);
  };
  const at = (day: number, clock: string) =>
    addDays(startOfDay(now), day) + toMinutes(clock) * MINUTE;
  const { ana, bruno, carla, diego, elisa } = PEOPLE;
  add(bruno, 'free', at(-40, '12:00'), 30, 'noshow');
  add(bruno, 'free', at(-18, '12:30'), 30, 'noshow');
  add(carla, 'free', at(-34, '14:00'), 30, 'attended');
  add(carla, 'free', at(-5, '14:30'), 30, 'attended');
  add(diego, 'lesson', at(-14, '18:00'), 120, 'attended');
  add(diego, 'lesson', at(-7, '18:00'), 60, 'attended');
  add(elisa, 'premium', at(-1, '19:00'), 30);
  add(diego, 'lesson', at(-1, '20:00'), 60);

  const next = (person: Person, kind: Kind, minutes: number, skip: number) => {
    const service = kind === 'lesson' ? 'aula' : 'mentoria';
    const slot = findSlots(state, { service, minutes, kind })[skip];
    if (slot) add(person, kind, slot.start, minutes);
  };
  next(ana, 'free', 30, 1);
  next(elisa, 'premium', 30, 2);
  next(diego, 'lesson', 120, 4);
  return state;
}
