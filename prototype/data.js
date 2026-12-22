/* Dados falsos e regras de negócio combinadas na sessão de grill. Tudo em memória. */
const MIN = 60000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

const RULES = {
  minAdvance: 24 * HOUR,
  maxAdvance: 30 * DAY,
  pixHold: 5 * MIN,
  cancelLimit: 24 * HOUR,
  freeEvery: 15 * DAY,
  maxNoShows: 2,
};

const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const MOMENTS = ['Estudante', 'Em transição', 'Júnior', 'Pleno ou mais'];
const SOURCES = ['LinkedIn', 'Instagram', 'YouTube', 'Indicação de alguém', 'Outro'];

let S; // estado único do protótipo

const toMin = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));
const toHHMM = (m) =>
  `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const startOfDay = (t) => new Date(t).setHours(0, 0, 0, 0);
const addDays = (t, n) => {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
};
const at = (offset, hhmm) => {
  const d = new Date(addDays(startOfDay(Date.now()), offset));
  d.setHours(Number(hhmm.slice(0, 2)), Number(hhmm.slice(3)));
  return d.getTime();
};

function initialState() {
  return {
    prices: { premium: 35, aula: 70 },
    availability: {
      0: [],
      1: [
        { s: '12:00', e: '14:00', k: 'free' },
        { s: '19:00', e: '21:00', k: 'premium' },
      ],
      2: [{ s: '18:00', e: '21:00', k: 'premium' }],
      3: [
        { s: '12:00', e: '14:00', k: 'free' },
        { s: '19:00', e: '21:00', k: 'premium' },
      ],
      4: [{ s: '14:00', e: '17:00', k: 'free' }],
      5: [{ s: '12:00', e: '13:30', k: 'free' }],
      6: [{ s: '09:00', e: '13:00', k: 'premium' }],
    },
    blocks: [], // dias fechados: { s, e }, início do primeiro e do último dia
    blockForm: { from: '', to: '', error: '' },
    openDays: [], // no celular, dias da semana abertos para editar
    bookings: [],
    released: {}, // e-mail -> nº de faltas já perdoadas
    marked: [], // presenças marcadas nesta sessão (permitem desfazer)
    nextId: 1,
    draft: { service: 'mentoria', hours: 1, slot: null, form: {}, errors: {} },
    pick: newPick(),
    variant: 'A',
    hold: null,
    notice: null,
    noSlots: false,
    client: null,
    me: null,
  };
}

const newPick = () => ({ day: null, month: 0, week: 0, filter: 'all', more: 5, minFree: 0 });

/* ---------- horários ---------- */
function rangeErrors(ranges) {
  return ranges.map((r, i) => {
    if (toMin(r.e) <= toMin(r.s)) return 'O fim precisa ser depois do início.';
    const clash = ranges.some(
      (o, j) => j !== i && toMin(r.s) < toMin(o.e) && toMin(o.s) < toMin(r.e)
    );
    return clash ? 'Esta faixa se sobrepõe a outra do mesmo dia.' : '';
  });
}

function windowsFor(weekday, service) {
  const all = S.availability[weekday];
  const errors = rangeErrors(all);
  const valid = all
    .filter((_, i) => !errors[i])
    .map((r) => ({ s: toMin(r.s), e: toMin(r.e), k: r.k }))
    .sort((a, b) => a.s - b.s);
  if (service === 'mentoria') return valid;
  // A aula ocupa qualquer faixa, então faixas encostadas viram uma só.
  return valid.reduce((acc, r) => {
    const last = acc[acc.length - 1];
    if (last && last.e === r.s) last.e = r.e;
    else acc.push({ ...r, k: 'aula' });
    return acc;
  }, []);
}

const isFree = (start, dur, ignoreId) => {
  const end = start + dur * MIN;
  const busy = S.bookings.filter((b) => b.status === 'confirmed' && b.id !== ignoreId);
  if (S.hold && !S.hold.expired) busy.push(S.hold);
  return !busy.some((b) => start < b.start + b.dur * MIN && b.start < end);
};

/* ---------- dias sem atendimento ---------- */
const isOff = (day) => S.blocks.some((b) => day >= b.s && day <= b.e);
const parseDay = (v) => {
  const [y, m, d] = v.split('-').map(Number);
  return y ? new Date(y, m - 1, d).getTime() : NaN;
};
const toDayValue = (t) => {
  const d = new Date(t);
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()]
    .map((n) => String(n).padStart(2, '0'))
    .join('-');
};
// Períodos que se cruzam ou se encostam viram um só.
function addBlock(s, e) {
  S.blocks = [...S.blocks, { s, e }]
    .sort((a, b) => a.s - b.s)
    .reduce((acc, b) => {
      const last = acc[acc.length - 1];
      if (last && b.s <= addDays(last.e, 1)) last.e = Math.max(last.e, b.e);
      else acc.push({ ...b });
      return acc;
    }, []);
}
const bookingsWithin = ({ s, e }) =>
  S.bookings.filter(
    (b) =>
      b.status === 'confirmed' && b.start > Date.now() && b.start >= s && b.start < addDays(e, 1)
  );

function getSlots({ service, dur, kind, ignoreId }) {
  if (S.noSlots) return [];
  const now = Date.now();
  const out = [];
  for (let d = 0; d <= 31; d++) {
    const day = addDays(startOfDay(now), d);
    if (isOff(day)) continue;
    for (const w of windowsFor(new Date(day).getDay(), service)) {
      for (let m = w.s; m + dur <= w.e; m += 30) {
        const start = at(d, toHHMM(m));
        if (start < now + RULES.minAdvance || start > now + RULES.maxAdvance) continue;
        if (kind && w.k !== kind) continue;
        if (w.k === 'free' && start < S.pick.minFree) continue;
        if (isFree(start, dur, ignoreId)) out.push({ start, day, kind: w.k });
      }
    }
  }
  return out;
}

const priceOf = (kind, dur) =>
  kind === 'free' ? 0 : kind === 'premium' ? S.prices.premium : (S.prices.aula * dur) / 60;

/* ---------- regras por aluno ---------- */
const norm = (email) => (email || '').trim().toLowerCase();
const byEmail = (email) => S.bookings.filter((b) => norm(b.email) === norm(email));
const freeNoShows = (email) =>
  byEmail(email).filter((b) => b.kind === 'free' && b.status === 'noshow').length;
const isBlocked = (email) =>
  freeNoShows(email) - (S.released[norm(email)] || 0) >= RULES.maxNoShows;

function checkFreeRules(email, start) {
  if (isBlocked(email)) return { type: 'faltas' };
  const mine = byEmail(email).filter((b) => b.kind === 'free');
  const open = mine.find((b) => b.status === 'confirmed' && b.start > Date.now());
  if (open) return { type: 'aberta', booking: open };
  const last = mine.filter((b) => b.status === 'attended').sort((a, b) => b.start - a.start)[0];
  const from = last && startOfDay(last.start + RULES.freeEvery);
  if (last && start < from) return { type: 'intervalo', from };
  return null;
}

/* ---------- agendamentos ---------- */
function addBooking(b) {
  const booking = { id: S.nextId++, status: 'confirmed', form: {}, ...b };
  S.bookings.push(booking);
  return booking;
}
const getBooking = (id) => S.bookings.find((b) => b.id === Number(id));

function seed() {
  const person = (name, email, form) => ({ name, email, form });
  const ana = person('Ana Souza', 'ana@example.com', {
    momento: 'Em transição',
    primeira: 'Sim',
    origem: 'LinkedIn',
    motivacao: 'Trabalho com logística e quero migrar para dados.',
  });
  const bruno = person('Bruno Lima', 'bruno@example.com', {
    momento: 'Estudante',
    primeira: 'Não',
    origem: 'Instagram',
  });
  const carla = person('Carla Mendes', 'carla@example.com', {
    momento: 'Júnior',
    primeira: 'Não',
    origem: 'Indicação de alguém',
    motivacao: 'Quero me preparar para a próxima promoção.',
  });
  const diego = person('Diego Rocha', 'diego@example.com', { tema: 'Lógica de programação' });
  const elisa = person('Elisa Prado', 'elisa@example.com', {
    momento: 'Pleno ou mais',
    primeira: 'Sim',
    origem: 'YouTube',
  });

  const past = (who, kind, day, time, dur, status) =>
    addBooking({
      ...who,
      service: kind === 'aula' ? 'aula' : 'mentoria',
      kind,
      start: at(day, time),
      dur,
      price: priceOf(kind, dur),
      status,
    });
  past(bruno, 'free', -40, '12:00', 30, 'noshow');
  past(bruno, 'free', -18, '12:30', 30, 'noshow');
  past(carla, 'free', -34, '14:00', 30, 'attended');
  past(carla, 'free', -5, '14:30', 30, 'attended');
  past(diego, 'aula', -14, '18:00', 120, 'attended');
  past(diego, 'aula', -7, '18:00', 60, 'attended');
  past(elisa, 'premium', -1, '19:00', 30, 'confirmed');
  past(diego, 'aula', -1, '20:00', 60, 'confirmed');

  const next = (who, service, kind, dur, skip) => {
    const slot = getSlots({ service, dur, kind })[skip];
    return addBooking({
      ...who,
      service,
      kind,
      dur,
      start: slot.start,
      price: priceOf(kind, dur),
    });
  };
  next(ana, 'mentoria', 'free', 30, 1);
  next(elisa, 'mentoria', 'premium', 30, 2);
  next(diego, 'aula', 'aula', 120, 4);
}

function resetState() {
  S = initialState();
  seed();
}

/* ---------- formatação ---------- */
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const fmt = (t, o) => new Intl.DateTimeFormat('pt-BR', o).format(t);
const fTime = (t) => fmt(t, { hour: '2-digit', minute: '2-digit' });
const fWeekday = (t) => fmt(t, { weekday: 'long' }).replace('-feira', '');
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const fDate = (t) => fmt(t, { day: 'numeric', month: 'long' }).replace(/^1 /, '1º ');
const fDay = (t) => cap(`${fWeekday(t)}, ${fDate(t)}`);
const fShort = (t) => fmt(t, { day: '2-digit', month: '2-digit' });
const fMoney = (v) =>
  `R$\u00a0${v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const fPrice = (v) => (v ? fMoney(v) : 'Grátis');
const fDur = (m) => (m < 60 ? `${m} minutos` : m === 60 ? '1 hora' : `${m / 60} horas`);

const KIND = { free: 'Mentoria grátis', premium: 'Mentoria premium', aula: 'Aula particular' };
const CONTACT = 'victor@brayner.dev';

/* Pessoa reconhecida: agendou neste aparelho ou chegou pelo link do e-mail.
   Digitar um e-mail não basta, senão qualquer um veria a agenda dos outros. */
const myBookings = () =>
  S.me
    ? byEmail(S.me)
        .filter((b) => b.status === 'confirmed' && b.start > Date.now())
        .sort((a, b) => a.start - b.start)
    : [];
const hasOpenFree = () => myBookings().some((b) => b.kind === 'free');
