/**
 * @jest-environment node
 */
import { ZodError } from 'zod';
import { ApiError } from '@/shared/api';
import { createNote, listNotes } from './notes';

const note = {
  id: '6f1c2b8e-4a5d-4c3e-9b7a-1d2e3f4a5b6c',
  title: 'Primeira nota',
  createdAt: '2026-01-01T00:00:00.000Z',
};

function mockFetch(status: number, body: unknown) {
  global.fetch = jest.fn().mockResolvedValue(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  );
}

describe('notes api', () => {
  beforeEach(() => {
    process.env.API_URL = 'http://backend.test';
    delete process.env.API_KEY;
  });

  it('identifies itself to the API when there is a key', async () => {
    process.env.API_KEY = 'chave-de-teste';
    mockFetch(200, []);

    await listNotes();

    expect(global.fetch).toHaveBeenCalledWith(
      'http://backend.test/notes',
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-api-key': 'chave-de-teste' }),
      })
    );
  });

  it('lists notes validated against the contract', async () => {
    mockFetch(200, [note]);

    await expect(listNotes()).resolves.toEqual([note]);
    expect(global.fetch).toHaveBeenCalledWith(
      'http://backend.test/notes',
      expect.objectContaining({ cache: 'no-store' })
    );
  });

  it('posts a new note as JSON', async () => {
    mockFetch(201, note);

    await expect(createNote({ title: 'Primeira nota' })).resolves.toEqual(note);
    expect(global.fetch).toHaveBeenCalledWith(
      'http://backend.test/notes',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ title: 'Primeira nota' }) })
    );
  });

  it('rejects a response that breaks the contract', async () => {
    mockFetch(200, [{ ...note, id: 'not-a-uuid' }]);

    await expect(listNotes()).rejects.toBeInstanceOf(ZodError);
  });

  it('throws ApiError on non-2xx responses', async () => {
    mockFetch(500, { message: 'boom' });

    await expect(listNotes()).rejects.toBeInstanceOf(ApiError);
  });
});
