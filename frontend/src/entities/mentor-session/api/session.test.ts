/**
 * @jest-environment node
 */
import { z } from 'zod';
import { closeSession, mentorRequest, openSession, requireMentor } from './session';

const jar = new Map<string, string>();
const set = jest.fn((name: string, value: string) => jar.set(name, value));
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (...args: [string, string]) => set(...args),
    delete: (name: string) => jar.delete(name),
  }),
}));
jest.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(`redirect ${path}`);
  },
}));

const mentor = { email: 'mentor@example.com', expiresAt: '2027-01-20T00:00:00.000Z' };
const fetchMock = jest.fn();

beforeEach(() => {
  jar.clear();
  global.fetch = fetchMock.mockReset();
});

it('keeps the token where the page cannot read it', async () => {
  await openSession('token', mentor.expiresAt);
  expect(set).toHaveBeenCalledWith(
    'mentor_session',
    'token',
    expect.objectContaining({
      httpOnly: true,
      sameSite: 'lax',
      expires: new Date(mentor.expiresAt),
    })
  );
});

it('sends to the login without asking the backend when there is no session', async () => {
  await expect(requireMentor()).rejects.toThrow('redirect /mentor/entrar');
  expect(fetchMock).not.toHaveBeenCalled();
});

it('lets the mentor in only when the backend confirms the session', async () => {
  jar.set('mentor_session', 'token');
  fetchMock.mockResolvedValueOnce(Response.json(mentor));
  await expect(requireMentor()).resolves.toEqual(mentor);
  expect(fetchMock.mock.calls[0][1].headers.authorization).toBe('Bearer token');

  fetchMock.mockResolvedValueOnce(new Response('', { status: 401 }));
  await expect(requireMentor()).rejects.toThrow('redirect /mentor/entrar');
});

it('does not treat a backend failure as a sign-out', async () => {
  jar.set('mentor_session', 'token');
  fetchMock.mockResolvedValue(new Response('', { status: 503 }));
  await expect(requireMentor()).rejects.toThrow('503');
});

it('signs out here even when the backend does not answer', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  jar.set('mentor_session', 'token');
  fetchMock.mockRejectedValue(new Error('offline'));
  await closeSession();
  expect(jar.size).toBe(0);
  expect(log).toHaveBeenCalled();
});

it('keeps the session header when the caller sends its own options', async () => {
  jar.set('mentor_session', 'token');
  fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
  await mentorRequest('/calendar/test/1', z.undefined(), { method: 'DELETE' });
  expect(fetchMock.mock.calls[0][1]).toMatchObject({
    method: 'DELETE',
    headers: { authorization: 'Bearer token' },
  });
});
