export type Service = 'mentoria' | 'aula';
export type Kind = 'free' | 'premium' | 'lesson';
export type MeetingStatus = 'confirmed' | 'attended' | 'noshow' | 'canceled' | 'canceledByMentor';

export type Answers = {
  stage?: string;
  firstTime?: string;
  source?: string;
  motivation?: string;
  topic?: string;
};

export type NewMeeting = {
  service: Service;
  kind: Kind;
  start: number;
  minutes: number;
  price: number;
  name: string;
  email: string;
  answers: Answers;
};

export type Meeting = NewMeeting & {
  id: number;
  status: MeetingStatus;
  moved?: boolean;
  refunded?: boolean;
};

export const KIND_NAMES: Record<Kind, string> = {
  free: 'Mentoria grátis',
  premium: 'Mentoria premium',
  lesson: 'Aula particular',
};

const ANSWER_NAMES: Record<keyof Answers, string> = {
  stage: 'Momento',
  firstTime: 'Primeira vez',
  source: 'Como ficou sabendo',
  motivation: 'Motivação',
  topic: 'Tema da aula',
};

export const answerFacts = (answers: Answers) =>
  (Object.keys(ANSWER_NAMES) as (keyof Answers)[]).flatMap((key) => {
    const value = answers[key];
    return value ? [{ label: ANSWER_NAMES[key], value }] : [];
  });

export type Prices = { premium: number; lesson: number };

export const priceOf = (prices: Prices, kind: Kind, minutes: number) =>
  kind === 'free' ? 0 : kind === 'premium' ? prices.premium : (prices.lesson * minutes) / 60;
