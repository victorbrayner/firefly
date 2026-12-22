// Google de mentira para o desenvolvimento e os testes: a tela de escolha de
// conta e a troca do código. Não guarda nada: o próprio código leva a escolha.
import { createServer } from 'node:http';

const CALENDAR = 'https://www.googleapis.com/auth/calendar.events.owned';
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const decode = (value) => JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));

const PEOPLE = [
  { label: 'Entrar como mentor', email: 'mentor@example.com', calendar: true },
  { label: 'Entrar com outra conta', email: 'outra@example.com', calendar: true },
  { label: 'Entrar sem liberar a agenda', email: 'mentor@example.com', calendar: false },
];

function chooser(query) {
  const back = (params) => {
    const url = new URL(query.get('redirect_uri'));
    url.search = new URLSearchParams({ ...params, state: query.get('state') }).toString();
    return url.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  };
  const links = PEOPLE.map(({ label, email, calendar }) => {
    const code = encode({
      email,
      calendar,
      nonce: query.get('nonce'),
      aud: query.get('client_id'),
      consent: query.get('prompt') === 'consent',
    });
    return `<p><a href="${back({ code })}">${label}</a></p>`;
  });
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Google de mentira</title>
<h1>Google de mentira</h1>${links.join('')}<p><a href="${back({ error: 'access_denied' })}">Cancelar</a></p>`;
}

function exchange(form) {
  const { email, calendar, nonce, aud, consent } = decode(form.get('code'));
  const claims = {
    iss: 'https://accounts.google.com',
    aud,
    exp: Math.floor(Date.now() / 1000) + 3600,
    nonce,
    email,
    email_verified: true,
  };
  return {
    access_token: 'fake-access',
    id_token: `${encode({ alg: 'none' })}.${encode(claims)}.`,
    scope: ['openid', 'email', calendar && CALENDAR].filter(Boolean).join(' '),
    ...(consent && { refresh_token: 'fake-refresh' }),
  };
}

createServer(async (request, response) => {
  const url = new URL(request.url, 'http://fake-google');
  const send = (status, type, body) =>
    response.writeHead(status, { 'content-type': type }).end(body);
  try {
    if (url.pathname === '/auth') {
      return send(200, 'text/html; charset=utf-8', chooser(url.searchParams));
    }
    if (url.pathname === '/token' && request.method === 'POST') {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const body = exchange(new URLSearchParams(Buffer.concat(chunks).toString()));
      return send(200, 'application/json', JSON.stringify(body));
    }
    return send(url.pathname === '/' ? 200 : 404, 'text/plain', 'Google de mentira');
  } catch {
    return send(400, 'application/json', '{"error":"invalid_grant"}');
  }
}).listen(9000);
