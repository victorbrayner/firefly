import { z } from 'zod';

// Dias sem atendimento, no calendário de Brasília. O primeiro e o último contam.
export const BLOCK_MAX_DAYS_AHEAD = 365;

export const BlockSchema = z
  .object({ first: z.iso.date(), last: z.iso.date() })
  .refine(({ first, last }) => first <= last, { path: ['last'] });

export const BlockListSchema = z.array(BlockSchema);

export type Block = z.infer<typeof BlockSchema>;
