import { z } from 'zod';
import { ReleasedMonthsSchema } from './releases';

export const SESSION_MINUTES = 30;
export const MIN_ADVANCE_HOURS = 24;

// O que o aluno pode marcar: o início de cada mentoria livre, em ordem. Não diz
// por que um horário falta.
export const OpeningsSchema = z.object({
  months: ReleasedMonthsSchema,
  starts: z.array(z.iso.datetime()),
});

export type Openings = z.infer<typeof OpeningsSchema>;
