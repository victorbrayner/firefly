/**
 * @jest-environment node
 */
import { NextRequest } from 'next/server';
import { finishLogin } from './finish-login';

const jar = new Map<string, string>();
jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => jar.set(name, value),
    delete: ({ name }: { name: string }) => jar.delete(name),
  }),
}));
jest.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path);
  },
}));

const fetchMock = jest.fn();
const back = async (query: string) => {
  const request = new NextRequest(`https://firefly.test/mentor/entrar/retorno?${query}`);
  return finishLogin(request).catch((error: Error) => error.message);
};

beforeEach(() => {
  jar.clear();
  jar.set('mentor_login', JSON.stringify({ state: 'state', nonce: 'nonce' }));
  global.fetch = fetchMock.mockReset();
});

it('opens the session and uses each attempt only once', async () => {
  const accepted = { status: 'ok', token: 'token', expiresAt: '2027-01-20T00:00:00.000Z' };
  fetchMock.mockResolvedValue(Response.json(accepted));
  expect(await back('state=state&code=code')).toBe('/mentor');
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ code: 'code', nonce: 'nonce' });
  expect(jar.get('mentor_session')).toBe('token');

  expect(await back('state=state&code=code')).toBe('/mentor/entrar?erro=expirado');
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

it('ignores a return that did not start in this browser', async () => {
  expect(await back('state=other&code=code')).toBe('/mentor/entrar?erro=expirado');
  expect(fetchMock).not.toHaveBeenCalled();
});

it.each([
  ['wrongAccount', 'conta'],
  ['missingCalendar', 'agenda'],
])('explains the refusal %s without opening a session', async (reason, problem) => {
  fetchMock.mockResolvedValue(Response.json({ status: 'refused', reason }));
  expect(await back('state=state&code=code')).toBe(`/mentor/entrar?erro=${problem}`);
  expect(jar.has('mentor_session')).toBe(false);
});

it('tells a cancelled login from a failed one', async () => {
  expect(await back('state=state&error=access_denied')).toBe('/mentor/entrar?erro=cancelado');

  jest.spyOn(console, 'error').mockImplementation(() => {});
  jar.set('mentor_login', JSON.stringify({ state: 'state', nonce: 'nonce' }));
  fetchMock.mockResolvedValue(new Response('', { status: 502 }));
  expect(await back('state=state&code=code')).toBe('/mentor/entrar?erro=falha');
});
