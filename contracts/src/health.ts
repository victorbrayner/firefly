import { z } from 'zod';

export const HealthStatusSchema = z.object({
  status: z.enum(['ok', 'degraded', 'down']),
  version: z.string().optional(),
});

export type HealthStatus = z.infer<typeof HealthStatusSchema>;
