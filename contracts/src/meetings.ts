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
// O aluno muda ou cancela sozinho até este prazo.
export const CHANGE_LIMIT_HOURS = 24;

// Cada mudança avisa os dois lados por e-mail: depois disto, só falando com o mentor.
export const MAX_MOVES = 3;

export const NAME_MAX = 120;
export const MOTIVATION_MAX = 1000;

// O aluno é reconhecido pelo e-mail: maiúsculas e espaços em volta não contam.
export const StudentEmailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

// O nome vai em mensagens para o e-mail digitado, que pode ser de outra pessoa: não leva
// links, endereços de site nem caracteres invisíveis.
export const StudentNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(NAME_MAX)
  .refine((name) => !/[\p{C}/\\:<>@]|[\p{L}\d-]{2,}\.\p{L}{2,}/u.test(name));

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
  // Se o último aviso (confirmação, mudança ou cancelamento) saiu para o aluno.
  emailed: z.boolean(),
  moved: z.boolean(),
  canceled: z.boolean(),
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
  // Muitos encontros marcados e cancelados em 24 horas, por esta pessoa ou no site todo.
  z.object({ reason: z.literal('dayLimit') }),
]);

export const MoveSessionSchema = z.object({ start: z.iso.datetime() });

// Por que a mudança ou o cancelamento não foi feito.
export const ChangeRefusalSchema = z.discriminatedUnion('reason', [
  z.object({ reason: z.literal('taken') }),
  z.object({ reason: z.literal('tooSoon'), from: z.iso.date() }),
  z.object({ reason: z.literal('tooLate') }),
  z.object({ reason: z.literal('canceled') }),
  z.object({ reason: z.literal('tooManyMoves') }),
  z.object({ reason: z.literal('tooManyAttempts') }),
]);

export type MoveSession = z.infer<typeof MoveSessionSchema>;
export type ChangeRefusal = z.infer<typeof ChangeRefusalSchema>;
export type BookRefusal = z.infer<typeof BookRefusalSchema>;
export type SessionAnswers = z.infer<typeof SessionAnswersSchema>;
export type BookSession = z.infer<typeof BookSessionSchema>;
export type Meeting = z.infer<typeof MeetingSchema>;
