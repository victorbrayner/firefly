import { z } from 'zod';

// Meses abertos para agendamento, como 2027-01. Dá para liberar o atual e os
// dois seguintes.
export const RELEASE_MONTHS_AHEAD = 2;

export const MonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
export const ReleaseSchema = z.object({ month: MonthSchema });
export const ReleasedMonthsSchema = z.array(MonthSchema);

export type Release = z.infer<typeof ReleaseSchema>;
