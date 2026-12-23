import { z } from 'zod';

const instant = z.iso.datetime({ offset: true });

export const BusyListSchema = z.array(z.object({ start: instant, end: instant }));

// Encontro na agenda do mentor. O link pode demorar: o Google cria a sala depois.
export const CalendarEventSchema = z.object({
  id: z.uuid(),
  start: instant,
  end: instant,
  meetLink: z.url().nullable(),
});

// `disconnected`: só um novo login do mentor resolve. `failed`: vale tentar de novo.
export const CalendarStatusSchema = z.object({ google: z.enum(['ok', 'disconnected', 'failed']) });

export const MoveEventSchema = z.object({ start: instant });

export type BusyList = z.infer<typeof BusyListSchema>;
export type CalendarEvent = z.infer<typeof CalendarEventSchema>;
export type CalendarStatus = z.infer<typeof CalendarStatusSchema>;
export type MoveEvent = z.infer<typeof MoveEventSchema>;
