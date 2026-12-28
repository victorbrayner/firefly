import { z } from 'zod';
import { StudentEmailSchema } from './meetings';

// O mentor procura e apaga pelo e-mail, que é como o aluno é reconhecido.
export const FindStudentSchema = z.object({ email: StudentEmailSchema });

export const FoundStudentSchema = z.object({
  // Nulo quando não há nenhum dado com esse e-mail.
  student: z
    .object({
      // O nome mais recente que a pessoa usou.
      name: z.string(),
      meetings: z.number().int().positive(),
      // Início do encontro ainda por acontecer, que será cancelado.
      upcoming: z.iso.datetime().nullable(),
    })
    .nullable(),
});

// Os dados foram apagados do Firefly; diz o que sobrou fora dele.
export const EraseResultSchema = z.object({
  // Se o aluno soube do cancelamento. Nulo quando não havia encontro marcado.
  emailed: z.boolean().nullable(),
  // Falso enquanto algum evento continua na Google Agenda. O Firefly tenta de novo sozinho.
  eventsRemoved: z.boolean(),
});

export type FindStudent = z.infer<typeof FindStudentSchema>;
export type FoundStudent = z.infer<typeof FoundStudentSchema>;
export type EraseResult = z.infer<typeof EraseResultSchema>;
