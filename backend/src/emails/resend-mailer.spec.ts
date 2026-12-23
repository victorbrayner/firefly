import type { Env } from '../config/env';
import { ResendMailer } from './resend-mailer';

const mailer = new ResendMailer({
  RESEND_URL: 'https://resend.test',
  RESEND_API_KEY: 're_test',
  EMAIL_FROM: 'Firefly <firefly@example.com>',
} as Env);
const fetchMock = jest.spyOn(global, 'fetch');
const email = {
  key: '1/confirmation',
  to: 'ana@example.com',
  subject: 'Oi',
  html: '<p>Oi</p>',
  text: 'Oi',
};
beforeEach(() => fetchMock.mockReset());

it('sends with a key that avoids repeated deliveries, and the file in base64', async () => {
  fetchMock.mockResolvedValueOnce(Response.json({ id: 'x' }));
  await mailer.send({ ...email, attachment: { filename: 'a.ics', content: 'olá' } });
  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe('https://resend.test/emails');
  expect(init?.headers).toMatchObject({
    authorization: 'Bearer re_test',
    'idempotency-key': '1/confirmation',
    'user-agent': expect.any(String),
  });
  expect(JSON.parse(String(init?.body))).toEqual({
    from: 'Firefly <firefly@example.com>',
    to: 'ana@example.com',
    subject: 'Oi',
    html: '<p>Oi</p>',
    text: 'Oi',
    attachments: [{ filename: 'a.ics', content: 'b2zDoQ==' }],
  });
});

it('fails with the short reason, without the address of the student', async () => {
  const message = 'Cannot deliver to ana@example.com';
  fetchMock.mockResolvedValueOnce(
    Response.json({ name: 'daily_quota_exceeded', message }, { status: 429 }),
  );
  await expect(mailer.send(email)).rejects.toThrow('Resend: 429, daily_quota_exceeded');
});

it('counts as sent what an earlier attempt already delivered', async () => {
  const reply = (name: string) => Response.json({ name }, { status: 409 });
  fetchMock.mockResolvedValueOnce(reply('invalid_idempotent_request'));
  await expect(mailer.send(email)).resolves.toBeUndefined();
  fetchMock.mockResolvedValueOnce(reply('concurrent_idempotent_requests'));
  await expect(mailer.send(email)).rejects.toThrow('concurrent_idempotent_requests');
});
