import { z } from 'zod';
import { MeetingSchema, SessionAnswersSchema } from './meetings';

// O encontro como o mentor o vê, com quem agendou e o que respondeu.
export const AgendaMeetingSchema = MeetingSchema.pick({
  id: true,
  start: true,
  end: true,
  meetLink: true,
}).extend({
  name: z.string(),
  email: z.string(),
  answers: SessionAnswersSchema,
  // O evento na Google Agenda não bate com o encontro. Nulo se está certo ou não deu para ver.
  event: z
    .discriminatedUnion('problem', [
      z.object({ problem: z.literal('missing') }),
      // Horário em que o evento está no Google.
      z.object({ problem: z.literal('moved'), start: z.iso.datetime() }),
    ])
    .nullable(),
});

// Encontros que ainda não terminaram, em ordem.
export const AgendaSchema = z.object({
  meetings: z.array(AgendaMeetingSchema),
  // `disconnected`: só um novo login do mentor resolve. `failed`: vale tentar de novo.
  google: z.enum(['ok', 'disconnected', 'failed']),
});

// O encontro foi cancelado; diz o que o mentor precisa resolver à mão.
export const AgendaCancelSchema = z.object({ emailed: z.boolean(), eventRemoved: z.boolean() });

export type AgendaMeeting = z.infer<typeof AgendaMeetingSchema>;
export type Agenda = z.infer<typeof AgendaSchema>;
export type AgendaCancel = z.infer<typeof AgendaCancelSchema>;
