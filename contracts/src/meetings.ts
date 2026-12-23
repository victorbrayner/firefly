import { z } from 'zod';

export const CAREER_STAGES = ['Estudante', 'Em transição', 'Júnior', 'Pleno ou mais'] as const;
export const SOURCES = [
  'LinkedIn',
  'Instagram',
  'YouTube',
  'Indicação de alguém',
  'Outro',
] as const;
export const NAME_MAX = 120;
export const MOTIVATION_MAX = 1000;

// O aluno é reconhecido pelo e-mail: maiúsculas e espaços em volta não contam.
export const StudentEmailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const SessionAnswersSchema = z.object({
  stage: z.enum(CAREER_STAGES),
  firstTime: z.boolean(),
  source: z.enum(SOURCES),
  motivation: z.string().trim().max(MOTIVATION_MAX).optional(),
});

export const BookSessionSchema = z.object({
  // Sorteado no navegador. Repetir o pedido com o mesmo id não marca de novo, e é
  // este id que dá acesso ao encontro: só quem agendou o conhece.
  id: z.uuidv4(),
  start: z.iso.datetime(),
  name: z.string().trim().min(1).max(NAME_MAX),
  email: StudentEmailSchema,
  answers: SessionAnswersSchema,
});

// O que o aluno vê do encontro. O link é nulo enquanto o Google não cria a sala.
export const MeetingSchema = z.object({
  id: z.uuidv4(),
  start: z.iso.datetime(),
  end: z.iso.datetime(),
  meetLink: z.url({ protocol: /^https$/ }).nullable(),
});

export type SessionAnswers = z.infer<typeof SessionAnswersSchema>;
export type BookSession = z.infer<typeof BookSessionSchema>;
export type Meeting = z.infer<typeof MeetingSchema>;
