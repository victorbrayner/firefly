// Google de mentira para o desenvolvimento e os testes: a tela de escolha de
// conta, a troca do código (que já leva a escolha), uma agenda e um Drive em memória. Também
// guarda os e-mails que iriam pelo Resend: /emails?to=<endereço> mostra o último.
import { createServer } from 'node:http';

const CALENDAR = 'https://www.googleapis.com/auth/calendar.events.owned';
const DRIVE = 'https://www.googleapis.com/auth/drive.file';
const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
const decode = (value) => JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));

const PEOPLE = [
  { label: 'Entrar como mentor', email: 'mentor@example.com', calendar: true },
  { label: 'Entrar com outra conta', email: 'outra@example.com', calendar: true },
  { label: 'Entrar sem liberar a agenda', email: 'mentor@example.com', calendar: false },
  {
    label: 'Entrar sem liberar o Drive',
    email: 'mentor@example.com',
    calendar: true,
    drive: false,
  },
];

function chooser(query) {
  const back = (params) => {
    const url = new URL(query.get('redirect_uri'));
    url.search = new URLSearchParams({ ...params, state: query.get('state') }).toString();
    return url.href.replaceAll('&', '&amp;').replaceAll('"', '&quot;');
  };
  const links = PEOPLE.map(({ label, email, calendar, drive = true }) => {
    const code = encode({
      email,
      calendar,
      drive,
      nonce: query.get('nonce'),
      aud: query.get('client_id'),
      consent: query.get('prompt') === 'consent',
    });
    return `<p><a href="${back({ code })}">${label}</a></p>`;
  });
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Google de mentira</title>
<h1>Google de mentira</h1>${links.join('')}<p><a href="${back({ error: 'access_denied' })}">Cancelar</a></p>`;
}

const DAY = 86_400_000;
// Amanhã às 14h de Brasília, para sempre haver um compromisso à frente.
const tomorrow = () => {
  const day = new Date(Date.now() - 3 * 3_600_000 + DAY).toISOString().slice(0, 10);
  return {
    start: { dateTime: `${day}T14:00:00-03:00` },
    end: { dateTime: `${day}T15:30:00-03:00` },
  };
};
const events = new Map();

/* Devolve [status, corpo]. */
function calendar(method, id, body) {
  if (method === 'GET' && !id) return [200, { items: [tomorrow(), ...events.values()] }];
  if (method === 'POST') {
    if (events.has(body.id)) return [409, {}];
    const uri = `https://meet.google.com/fake-${body.id.slice(0, 8)}`;
    const conferenceData = { entryPoints: [{ entryPointType: 'video', uri }] };
    events.set(body.id, { ...body, status: 'confirmed', conferenceData });
    return [200, events.get(body.id)];
  }
  const event = events.get(id);
  if (!event) return [404, {}];
  if (method === 'PATCH') Object.assign(event, body);
  if (method === 'DELETE') events.delete(id);
  return method === 'DELETE' ? [204, null] : [200, event];
}

const files = [];
/* Devolve [status, corpo]. As buscas só entendem as que o Firefly faz. */
function drive(method, { pathname, searchParams }, body) {
  if (method === 'DELETE') {
    const index = files.findIndex(({ id }) => pathname.endsWith(`/${id}`));
    if (index < 0) return [404, {}];
    files.splice(index, 1);
    return [204, null];
  }
  if (method === 'POST') {
    const upload = pathname.startsWith('/upload/');
    // O corpo do envio tem duas partes: a descrição e o arquivo.
    const start = body.indexOf('{');
    const about = JSON.parse(
      body.subarray(start, upload ? body.indexOf('\r\n--', start) : undefined)
    );
    const content = body.subarray(body.lastIndexOf('\r\n\r\n') + 4, body.lastIndexOf('\r\n--'));
    const file = { ...about, id: `file${Date.now()}${files.length}` };
    files.push(upload ? { ...file, size: String(content.length) } : file);
    return [200, files.at(-1)];
  }
  const q = searchParams.get('q') ?? '';
  const parent = /'(\w+)' in parents/.exec(q)?.[1];
  const found = files.filter(({ parents }) =>
    q ? (parent ? parents?.[0] === parent : !parents) : true
  );
  return [200, { files: found }];
}

const emails = [];
/* Devolve [status, tipo, corpo]. */
function mailbox(method, to, email) {
  if (method === 'POST') {
    emails.push(email);
    return [200, 'application/json', JSON.stringify({ id: String(emails.length) })];
  }
  const last = emails.findLast((item) => !to || item.to === to);
  return last
    ? [200, 'text/html; charset=utf-8', last.html]
    : [404, 'text/plain; charset=utf-8', 'Nenhum e-mail.'];
}

function exchange(form) {
  if (form.get('grant_type') === 'refresh_token') {
    return { access_token: 'fake-access', expires_in: 3600 };
  }
  const { email, calendar, drive, nonce, aud, consent } = decode(form.get('code'));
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
    scope: ['openid', 'email', calendar && CALENDAR, drive && DRIVE].filter(Boolean).join(' '),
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
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    const text = raw.toString();
    if (url.pathname === '/token' && request.method === 'POST') {
      const body = exchange(new URLSearchParams(text));
      return send(200, 'application/json', JSON.stringify(body));
    }
    if (url.pathname === '/emails') {
      const email = text ? JSON.parse(text) : null;
      return send(...mailbox(request.method, url.searchParams.get('to'), email));
    }
    if (/^\/(upload\/)?drive\//.test(url.pathname)) {
      const [status, body] = drive(request.method, url, raw);
      return send(status, 'application/json', body ? JSON.stringify(body) : undefined);
    }
    const [, id] = /^\/calendars\/primary\/events(?:\/(\w+))?$/.exec(url.pathname) ?? [null];
    if (url.pathname.startsWith('/calendars/primary/events')) {
      const [status, body] = calendar(request.method, id, text ? JSON.parse(text) : null);
      return send(status, 'application/json', body ? JSON.stringify(body) : undefined);
    }
    return send(url.pathname === '/' ? 200 : 404, 'text/plain', 'Google de mentira');
  } catch {
    return send(400, 'application/json', '{"error":"invalid_grant"}');
  }
}).listen(9000);
