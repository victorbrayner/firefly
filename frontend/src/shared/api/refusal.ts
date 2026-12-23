import type { ZodType, z } from 'zod';
import { ApiError } from './request';

/* A API recusou por uma regra (409) ou por excesso (429) e disse o motivo. */
export function readRefusal<T extends ZodType>(error: unknown, schema: T): z.infer<T> | null {
  if (!(error instanceof ApiError) || (error.status !== 409 && error.status !== 429)) return null;
  try {
    return schema.parse(JSON.parse(error.body));
  } catch {
    return null;
  }
}
