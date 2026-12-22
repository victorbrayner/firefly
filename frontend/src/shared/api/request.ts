import type { ZodType, z } from 'zod';

// Cliente da API do backend. Roda no servidor do Next (server components e
// server actions): API_URL aponta para o backend na rede interna.
// Toda resposta é validada com o schema de contracts/ antes de ser usada.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: string
  ) {
    super(`API respondeu ${status}`);
  }
}

function baseUrl(): string {
  return process.env.API_URL ?? 'http://localhost:8000';
}

export async function request<T extends ZodType>(
  path: string,
  schema: T,
  init?: RequestInit
): Promise<z.infer<T>> {
  const response = await fetch(`${baseUrl()}${path}`, {
    cache: 'no-store',
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(process.env.API_KEY ? { 'x-api-key': process.env.API_KEY } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new ApiError(response.status, await response.text());
  }
  // 204 não tem corpo: use z.undefined().
  return schema.parse(response.status === 204 ? undefined : await response.json());
}
