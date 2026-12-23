import { z } from 'zod';

export const CAREER_STAGES = ['Estudante', 'Em transição', 'Júnior', 'Pleno ou mais'] as const;
export const SOURCES = [
  'LinkedIn',
  'Instagram',
  'YouTube',
  'Indicação de alguém',
  'Outro',
] as const;
// Mentoria grátis: uma marcada por vez, com intervalo, e pausa depois das faltas.
export const FREE_INTERVAL_DAYS = 15;
export const MAX_NO_SHOWS = 2;

export const NAME_MAX = 120;
export const MOTIVATION_MAX = 1000;

// O aluno é reconhecido pelo e-mail: maiúsculas e espaços em volta não contam.
export const StudentEmailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

// O nome vai em mensagens para o e-mail digitado, que pode ser de outra pessoa: não leva
// links nem quebras de linha.
export const StudentNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(NAME_MAX)
  .refine((name) => !/[\n\r\t/\\:<>@]/.test(name));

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
  name: StudentNameSchema,
  email: StudentEmailSchema,
  answers: SessionAnswersSchema,
});

// O que o aluno vê do encontro. O link é nulo enquanto o Google não cria a sala.
export const MeetingSchema = z.object({
  id: z.uuidv4(),
  start: z.iso.datetime(),
  end: z.iso.datetime(),
  meetLink: z.url({ protocol: /^https$/ }).nullable(),
  // Se a confirmação saiu para o e-mail do aluno.
  emailed: z.boolean(),
});

// Por que o encontro não foi marcado. Fala só de quem pediu e nunca traz dados de um
// encontro: qualquer um pode digitar o e-mail de outra pessoa.
export const BookRefusalSchema = z.discriminatedUnion('reason', [
  z.object({ reason: z.literal('taken') }),
  z.object({ reason: z.literal('alreadyBooked') }),
  // Primeiro dia, no calendário de Brasília, em que volta a ser possível.
  z.object({ reason: z.literal('tooSoon'), from: z.iso.date() }),
  z.object({ reason: z.literal('paused') }),
  z.object({ reason: z.literal('tooManyAttempts') }),
]);

export type BookRefusal = z.infer<typeof BookRefusalSchema>;
export type SessionAnswers = z.infer<typeof SessionAnswersSchema>;
export type BookSession = z.infer<typeof BookSessionSchema>;
export type Meeting = z.infer<typeof MeetingSchema>;
