import { NoteListSchema, NoteSchema, type CreateNote, type Note } from 'contracts';
import type { ZodTypeAny, z } from 'zod';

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

async function request<T extends ZodTypeAny>(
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
  return schema.parse(await response.json());
}

export const api = {
  listNotes: (): Promise<Note[]> => request('/notes', NoteListSchema),
  createNote: (input: CreateNote): Promise<Note> =>
    request('/notes', NoteSchema, { method: 'POST', body: JSON.stringify(input) }),
};
