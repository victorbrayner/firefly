/* Rotas, ações e barra de cenários do protótipo */
const $ = (q) => document.querySelector(q);
// Navegação feita pelo próprio fluxo: passa sem perguntar.
let allowed = null;
let swapped = false;
const go = (hash) => {
  if (location.hash === hash) return render(true);
  allowed = hash;
  location.hash = hash;
};
const swap = (hash) => {
  allowed = hash;
  swapped = true;
  location.replace(hash);
};

function parseRoute(hash = location.hash) {
  const [a = '', b, c] = hash.replace(/^#\/?/, '').split('/');
  if (a === 'mentor') return { name: 'mentor', page: b || 'agenda' };
  return { name: a, id: b, extra: c };
}

const VIEWS = {
  '': viewHome,
  agendar: viewPicker,
  remarcar: viewPicker,
  dados: viewForm,
  pix: viewPix,
  pronto: viewDone,
  email: viewEmail,
  gerenciar: viewManage,
  aviso: viewNotice,
};
const ADMIN = {
  agenda: viewAgenda,
  disponibilidade: viewAvailability,
  servicos: viewServices,
  alunos: viewClients,
  relatorios: viewReports,
};

let keep = false; // mantém filtro e horário ao voltar para a escolha

/* Prepara o estado ao entrar numa rota. Devolve um hash quando precisa redirecionar. */
function enter(r) {
  if (r.name === 'mentor') return ADMIN[r.page] ? null : '#/mentor/agenda';
  if (!VIEWS[r.name]) return '#/';
  if (r.name === 'agendar') {
    if (!['mentoria', 'aula'].includes(r.id)) return '#/agendar/mentoria';
    S.hold = null;
    if (S.draft.done || S.draft.service !== r.id || !keep) {
      const form = S.draft.done ? {} : S.draft.form;
      if (!keep || S.draft.service !== r.id) S.pick = newPick();
      S.draft = { service: r.id, hours: 1, slot: null, form, errors: {} };
    }
    keep = false;
  }
  if (r.name === 'remarcar') {
    const b = getBooking(r.id);
    if (!b || b.status !== 'confirmed' || b.start - Date.now() < RULES.cancelLimit)
      return b ? `#/gerenciar/${b.id}` : '#/';
    S.pick = newPick();
    S.draft = { ...S.draft, slot: null, done: true };
  }
  if (r.name === 'dados') {
    if (!S.draft.slot || S.draft.done) return '#/';
    S.hold = null;
  }
  if (r.name === 'pix' && !S.hold) return S.draft.slot && !S.draft.done ? '#/dados' : '#/';
  if (r.name === 'aviso' && !S.notice) return '#/';
  if (['pronto', 'email', 'gerenciar'].includes(r.name)) {
    const b = getBooking(r.id);
    if (!b) return '#/';
    S.me = b.email; // o link do e-mail identifica a pessoa
  }
  return null;
}

let here = { name: '' }; // a tela à vista
function render(entering = false) {
  const route = parseRoute();
  if (entering) {
    const redirect = enter(route);
    if (redirect) return swap(redirect);
    here = route;
  }
  const focusKey = document.activeElement?.dataset?.k;
  const html = route.name === 'mentor' ? ADMIN[route.page]() : VIEWS[route.name](route);
  stopFlight();
  const app = $('#app');
  const before = entering ? null : pickerRects();
  app.innerHTML = html;
  app.classList.toggle('entering', entering);
  $('#protobar').innerHTML = protobar(route);
  tick();
  animatePicker(before);
  if (entering) flyIn(route);
  if (entering) {
    window.scrollTo(0, 0);
    $('#app h1')?.focus({ preventScroll: true });
  } else if (focusKey) {
    app.querySelector(`[data-k="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }
}

/* ---------- o vaga-lume que voa e pousa ----------
   Na página inicial, sai do logotipo e vira o ponto final do título (só na primeira vez). Na
   confirmação, sai da última etapa e vira o sinal de "marcado" (uma vez por encontro).
   Sem o voo, o destino já aparece no lugar. */
let landed = false;
const arrived = new Set();
let flight = null;
const FLYER_DOT = 8.8; // largura do ponto no desenho do logotipo

function stopFlight() {
  flight?.remove();
  flight = null;
}

async function flyAndLand({ from, to, target, wait, ms, onStart, onLand }) {
  target.style.visibility = 'hidden';
  // Espera as fontes e a entrada da tela, senão o ponto de pouso muda no meio do voo.
  await Promise.all([document.fonts.ready, new Promise((r) => setTimeout(r, wait))]);
  if (!target.isConnected) return;

  const dot = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + scrollX + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width };
  };
  const a = dot(from);
  const b = dot(to);
  const c1 = { x: a.x + (b.x - a.x) * 0.5, y: a.y - 24 };
  const c2 = { x: Math.min(b.x + 110, innerWidth - 40), y: a.y + (b.y - a.y) * 0.25 };
  const curve = (t, k) =>
    (1 - t) ** 3 * a[k] +
    3 * (1 - t) ** 2 * t * c1[k] +
    3 * (1 - t) * t ** 2 * c2[k] +
    t ** 3 * b[k];
  // Cresce só na chegada: um ponto grande não pousaria, cairia.
  const size = (e) => a.w + (b.w - a.w) * (b.w > a.w * 2 ? e ** 5 : e);
  const frames = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const e = t * t * (3 - 2 * t);
    const wobble = Math.sin(t * Math.PI * 5) * 9 * Math.sin(t * Math.PI);
    return {
      transform: `translate(${curve(e, 'x')}px, ${curve(e, 'y') + wobble}px) scale(${size(e) / FLYER_DOT})`,
    };
  });

  const flyer = document.createElement('div');
  flyer.className = 'flyer';
  flyer.append($('.wm-i svg').cloneNode(true));
  document.body.append(flyer);
  flight = flyer;
  onStart?.();
  const finished = (animation) => animation.finished.catch(() => {});
  await finished(flyer.animate(frames, { duration: ms, fill: 'forwards' }));
  if (flight !== flyer) return;
  // Pousou: recolhe as asas e o destino assume o lugar dele.
  target.style.visibility = '';
  flyer.classList.add('resting');
  onLand?.();
  await finished(
    flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' })
  );
  if (flight === flyer) stopFlight();
}

function flyIn(route) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (route.name === '' && !landed) {
    landed = true;
    const logo = $('.wm-i svg');
    flyAndLand({
      from: logo.querySelector('circle'),
      to: $('.stop'),
      target: $('.stop'),
      wait: 600,
      ms: 2000,
      onStart: () => (logo.style.opacity = 0),
      onLand: () => {
        // O pingo do logotipo acende de novo.
        logo.style.opacity = '';
        logo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
      },
    });
  }
  if (route.name === 'pronto' && $('.steps-dot') && !arrived.has(route.id)) {
    arrived.add(route.id);
    const mark = $('.check');
    mark.classList.add('waiting');
    flyAndLand({
      from: $('.steps-dot'),
      to: mark.querySelector('.core'),
      target: mark,
      wait: 750, // o ponto termina de andar até "Pronto"
      ms: 1200,
      onLand: () => mark.classList.replace('waiting', 'landed'),
    });
  }
}

/* ---------- movimento na escolha de horário ----------
   Cada animação responde a um gesto: a seleção desliza até o novo dia, os horários entram
   do lado para onde a pessoa andou no tempo e uma luz voa do horário até a barra. */
const GLIDERS = ['.cal-grid', '.week', '.seg', '.doors'];
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
let lastPick = null;

const pressedRect = (group) => {
  const el = $(`#app ${group}`);
  const on = el?.querySelector('[aria-pressed="true"]');
  if (!on) return null;
  const a = el.getBoundingClientRect();
  const b = on.getBoundingClientRect();
  return { on, x: b.left - a.left, y: b.top - a.top, w: b.width, h: b.height };
};
const pickerRects = () => ({
  groups: GLIDERS.map(pressedRect),
  bar: Boolean($('.pickbar')),
});

function animatePicker(before) {
  const old = lastPick;
  lastPick = $('.slots, .cal-grid')
    ? { ...S.pick, variant: S.variant, hours: S.draft.hours, slot: S.draft.slot?.start }
    : null;
  const now = lastPick;
  if (!before || !old || !now || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const same = (k) => old[k] === now[k];
  if (!same('variant')) return;

  // 1. a marca de seleção desliza
  GLIDERS.forEach((group, i) => {
    if ((group === '.cal-grid' && !same('month')) || (group === '.week' && !same('week'))) return;
    const a = before.groups[i];
    const b = pressedRect(group);
    if (!a || !b || (a.x === b.x && a.y === b.y)) return;
    b.on.animate(
      [
        {
          transformOrigin: '0 0',
          transform: `translate(${a.x - b.x}px, ${a.y - b.y}px) scale(${a.w / b.w}, ${a.h / b.h})`,
        },
        { transformOrigin: '0 0', transform: 'none' },
      ],
      { duration: 320, easing: EASE, pseudoElement: '::before' }
    );
  });

  // 2. mês e semana entram pelo lado da navegação
  const slide = (els, dx, dy, step = 0) =>
    [...els].forEach((el, i) =>
      el.animate(
        [
          { opacity: 0, transform: `translate(${dx}px, ${dy}px)` },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 300, delay: Math.min(i, 12) * step, easing: EASE, fill: 'backwards' }
      )
    );
  const all = (q) => document.querySelectorAll(`#app ${q}`);
  if (!same('month'))
    slide(all('.cal-grid > :not(.dow)'), 24 * Math.sign(now.month - old.month), 0);
  if (!same('week')) slide(all('.wday'), 24 * Math.sign(now.week - old.week), 0, 18);

  // 3. horários em cascata
  if (!same('filter') || !same('hours')) slide(all('.slot'), 0, 10, 24);
  else if (!same('day') && now.variant !== 'B')
    slide(all('.slot'), 16 * Math.sign(now.day - old.day), 0, 28);
  if (!same('more')) slide([...all('.dayrow')].slice(old.more), 0, 16, 50);

  // 4. a luz voa do horário escolhido até a barra
  const bar = $('.pickbar');
  if (!same('slot') && bar && now.slot) {
    if (!before.bar)
      bar.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], {
        duration: 320,
        easing: EASE,
      });
    else slide(bar.querySelectorAll('strong, div span'), 0, 6, 30);
    const slot = $('.slot[aria-pressed="true"]');
    slot?.animate([{ transform: 'scale(0.94)' }, { transform: 'none' }], {
      duration: 280,
      easing: EASE,
    });
    if (slot) fly(slot, bar.querySelector('.pick-light'));
  }
}

function fly(from, to) {
  const a = from.getBoundingClientRect();
  const bar = to.closest('.pickbar');
  const b = to.getBoundingClientRect();
  // A barra pode ainda estar subindo: usa a posição final dela.
  const end = {
    x: b.left + b.width / 2,
    y: innerHeight - bar.offsetHeight + to.offsetTop + to.offsetHeight / 2,
  };
  const start = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
  const light = document.createElement('i');
  light.className = 'spark';
  document.body.append(light);
  const pos = (x, y, s) => ({ transform: `translate(${x}px, ${y}px) scale(${s})` });
  const lift = Math.min(start.y, end.y) - 36;
  to.animate([{ opacity: 0 }, { opacity: 0, offset: 0.95 }, { opacity: 1 }], { duration: 620 });
  light
    .animate(
      [
        pos(start.x, start.y, 0.6),
        { ...pos((start.x * 2 + end.x) / 3, lift, 1.3), offset: 0.35 },
        pos(end.x, end.y, 1),
      ],
      { duration: 620, easing: 'ease-in-out' }
    )
    .finished.finally(() => light.remove());
}

/* ---------- barra do protótipo ---------- */
function protobar(route) {
  const mentor = route.name === 'mentor';
  const picker = ['agendar', 'remarcar'].includes(route.name);
  const waiting = S.hold && !S.hold.expired && !S.hold.paid;
  return `<div class="proto">
    <b>Protótipo</b>
    <a href="#/" ${mentor ? '' : 'aria-current="true"'}>Aluno</a>
    <a href="#/mentor/agenda" ${mentor ? 'aria-current="true"' : ''}>Mentor</a>
    ${
      picker
        ? `<span class="vars" role="group" aria-label="Variação da tela">${[
            ['A', 'Mês'],
            ['B', 'Lista'],
            ['C', 'Semana'],
          ]
            .map(
              ([k, n]) =>
                `<button data-act="variant" data-v="${k}" aria-pressed="${S.variant === k}" title="Variação ${k}: ${n}">${k}<span class="long">: ${n}</span></button>`
            )
            .join('')}</span>`
        : ''
    }
    ${waiting ? '<button data-act="simPay">Simular pagamento</button>' : ''}
    <details class="menu"><summary>Cenários</summary><div>
      <p>Preencher formulário como</p>
      <button data-act="as" data-v="novo">Aluno novo</button>
      <button data-act="as" data-v="ana">Já tem mentoria marcada, em outro aparelho</button>
      <button data-act="as" data-v="carla">Fez mentoria há 5 dias</button>
      <button data-act="as" data-v="bruno">Pausado por faltas</button>
      <p>Voltar ao site já reconhecido</p>
      <button data-act="known" data-v="ana">Tem mentoria grátis marcada</button>
      <button data-act="known" data-v="elisa">Tem mentoria paga marcada</button>
      <p>Página inicial</p>
      <button data-act="simTaken">Alguém reserva o próximo grátis</button>
      <p>Pix</p>
      <button data-act="simPay" ${waiting ? '' : 'disabled'}>Simular pagamento</button>
      <button data-act="simExpire" ${waiting ? '' : 'disabled'}>Expirar o tempo agora</button>
      <p>Link do e-mail</p>
      <button data-act="openAs" data-v="free">Encontro grátis</button>
      <button data-act="openAs" data-v="premium">Encontro pago</button>
      <button data-act="openAs" data-v="late">Encontro pago em menos de 24h</button>
      <p>Geral</p>
      <button data-act="toggleSlots">${S.noSlots ? 'Devolver horários à agenda' : 'Deixar a agenda sem horários'}</button>
      <button data-act="clearAgenda">Mentor sem encontros marcados</button>
      <button data-act="reset">Recomeçar do zero</button>
    </div></details>
  </div>`;
}

const PEOPLE = {
  novo: { name: 'Marina Alves', email: 'marina@example.com' },
  ana: { name: 'Ana Souza', email: 'ana@example.com' },
  carla: { name: 'Carla Mendes', email: 'carla@example.com' },
  bruno: { name: 'Bruno Lima', email: 'bruno@example.com' },
};

/* ---------- avisos rápidos e diálogo ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 4500);
}

function askCancel({ id, by }) {
  const b = getBooking(id);
  const mentor = by === 'mentor';
  const refund = b.price > 0 && (mentor || b.start - Date.now() >= RULES.cancelLimit);
  const text = !b.price
    ? 'O horário volta para a agenda.'
    : refund
      ? `O valor de ${fMoney(b.price)} será devolvido por inteiro via Pix.`
      : `Faltam menos de 24 horas, então o valor de ${fMoney(b.price)} não será devolvido.`;
  const d = $('#dialog');
  d.innerHTML = `<h2 id="dialog-title">Cancelar ${mentor ? `o encontro com ${esc(b.name)}` : 'este encontro'}?</h2>
    <p>${fDay(b.start)}, às ${fTime(b.start)}. ${text}</p>
    <div class="row"><button class="btn" data-act="closeDialog" autofocus>Manter encontro</button>
    <button class="btn danger" data-act="cancel" data-id="${b.id}" data-by="${by || ''}">Cancelar encontro</button></div>`;
  d.showModal();
}

/* ---------- fluxo ---------- */
function submitBooking() {
  const { service, slot, form, hours } = S.draft;
  const errors = {};
  if (!form.name?.trim()) errors.name = 'Escreva o seu nome.';
  if (!/^\S+@\S+\.\S+$/.test((form.email || '').trim()))
    errors.email = 'Confira o e-mail. Exemplo: nome@email.com';
  if (service === 'aula') {
    if (!form.tema?.trim()) errors.tema = 'Conte o que você quer aprender.';
  } else {
    if (!form.momento) errors.momento = 'Escolha uma opção.';
    if (!form.primeira) errors.primeira = 'Escolha sim ou não.';
    if (!form.origem) errors.origem = 'Escolha uma opção.';
  }
  S.draft.errors = errors;
  const firstError = Object.keys(errors)[0];
  if (firstError) {
    render();
    $(`#i-${firstError}`)?.focus();
    return;
  }
  if (slot.kind === 'free') {
    const problem = checkFreeRules(form.email, slot.start);
    if (problem) {
      S.notice = problem;
      return go('#/aviso');
    }
  }
  const dur = service === 'aula' ? hours * 60 : 30;
  const { name, email, ...rest } = form;
  const data = {
    service,
    kind: slot.kind,
    start: slot.start,
    dur,
    price: priceOf(slot.kind, dur),
    name: name.trim(),
    email: email.trim(),
    form: rest,
  };
  if (data.price) {
    S.hold = { ...data, expires: Date.now() + RULES.pixHold };
    go('#/pix');
  } else {
    finish(data);
  }
}

function finish(data) {
  const b = addBooking(data);
  S.draft.done = true;
  S.hold = null;
  swap(`#/pronto/${b.id}`);
}

function tick() {
  const h = S.hold;
  if (!h || h.expired || h.paid) return;
  const left = Math.max(0, h.expires - Date.now());
  if (left === 0) {
    h.expired = true;
    if (leaveTo) $('#dialog').close(); // não há mais reserva a perder
    if (parseRoute().name === 'pix') {
      render();
      $('#app h1')?.focus();
    }
    return;
  }
  const count = $('#count');
  if (!count) return;
  const s = Math.ceil(left / 1000);
  count.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('#ring').style.strokeDashoffset = 100 - (left / RULES.pixHold) * 100;
  if (s === 60) $('#pix-live').textContent = 'Falta 1 minuto para pagar.';
}
setInterval(tick, 1000);

const ACTIONS = {
  /* aluno */
  quick(d) {
    S.draft = {
      service: d.service,
      hours: 1,
      slot: { start: Number(d.start), kind: d.kind },
      form: S.draft.done ? {} : S.draft.form,
      errors: {},
    };
    S.pick = newPick();
    go('#/dados');
  },
  slot(d) {
    S.draft.slot = { start: Number(d.start), kind: d.kind };
    render();
  },
  filter(d) {
    S.pick.filter = d.v;
    if (d.v !== 'all' && S.draft.slot && S.draft.slot.kind !== d.v) S.draft.slot = null;
    render();
  },
  day(d) {
    S.pick.day = Number(d.v);
    render();
    // No celular os horários ficam abaixo do calendário.
    if (S.variant === 'A' && innerWidth <= 860) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      $('.month section:last-child').scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
    }
  },
  month(d) {
    S.pick.month += Number(d.v);
    S.pick.follow = true;
    render();
  },
  week(d) {
    S.pick.week += Number(d.v);
    S.pick.follow = true;
    render();
  },
  more() {
    S.pick.more += 5;
    render();
  },
  hours(d) {
    S.draft.hours = Number(d.v);
    S.draft.slot = null;
    render();
  },
  toForm: () => go('#/dados'),
  keepSlot() {
    keep = true;
  },
  move(d) {
    const b = getBooking(d.id);
    b.start = S.draft.slot.start;
    b.moved = true;
    S.draft.slot = null;
    swap(`#/pronto/${b.id}`);
  },
  otherSlot() {
    const hash = `#/agendar/${S.draft.service}`;
    const change = () => {
      S.draft.slot = null;
      keep = true;
      go(hash);
    };
    // Com o Pix vencido não há reserva a perder.
    if (atRisk()) askLeave(hash, change, 'trocar');
    else change();
  },
  retryPix() {
    S.hold = { ...S.hold, expired: false, expires: Date.now() + RULES.pixHold };
    render();
    $('#app h1')?.focus();
  },
  copyPix() {
    navigator.clipboard?.writeText(PIX_CODE).catch(() => {});
    toast('Código copiado. Agora cole no aplicativo do seu banco.');
  },
  goPremium() {
    S.pick = { ...newPick(), filter: 'premium' };
    S.draft.slot = null;
    keep = true;
    go('#/agendar/mentoria');
  },
  goFreeLater() {
    S.pick = { ...newPick(), filter: 'free', minFree: S.notice.from };
    S.draft.slot = null;
    keep = true;
    go('#/agendar/mentoria');
  },
  askCancel,
  leave: () => leaveTo?.(),
  closeDialog: () => $('#dialog').close(),
  cancel(d) {
    const b = getBooking(d.id);
    const mentor = d.by === 'mentor';
    b.refund = b.price > 0 && (mentor || b.start - Date.now() >= RULES.cancelLimit);
    b.status = mentor ? 'canceledByMentor' : 'canceled';
    $('#dialog').close();
    render(!mentor);
    toast(
      mentor ? `Encontro cancelado. ${b.name} será avisado por e-mail.` : 'Encontro cancelado.'
    );
  },

  /* mentor */
  mark(d) {
    const b = getBooking(d.id);
    const before = isBlocked(b.email);
    b.status = d.v;
    if (!S.marked.includes(b.id)) S.marked.push(b.id);
    render();
    if (!before && isBlocked(b.email)) toast(`${b.name} agora só agenda horário pago.`);
  },
  unmark(d) {
    getBooking(d.id).status = 'confirmed';
    S.marked = S.marked.filter((id) => id !== Number(d.id));
    render();
  },
  rangeKind(d) {
    S.availability[d.d][d.i].k = d.v;
    render();
  },
  rangeDel(d) {
    S.availability[d.d].splice(Number(d.i), 1);
    render();
    $(`[data-k="add${d.d}"]`)?.focus();
  },
  rangeAdd(d) {
    const list = S.availability[d.d];
    const end = Math.max(0, ...list.map((r) => toMin(r.e)));
    const s = end ? Math.min(end + 60, 21 * 60) : 9 * 60;
    list.push({ s: toHHMM(s), e: toHHMM(s + 60), k: 'free' });
    render();
  },
  dayToggle(d) {
    const day = Number(d.d);
    const open = !S.openDays.includes(day);
    S.openDays = open ? [...S.openDays, day] : S.openDays.filter((x) => x !== day);
    render();
    if (open) unfold($(`#plan-${day}`));
  },
  unblock(d) {
    const [b] = S.blocks.splice(Number(d.i), 1);
    render();
    $('#block-from').focus();
    toast(`${blockLabel(b)}: aberto de novo para agendamentos.`);
  },
  client(d) {
    // No celular, tocar no nome aberto fecha. O nome tocado não sai do lugar.
    const button = () => $(`[data-act="client"][data-v="${CSS.escape(d.v)}"]`);
    const top = button().getBoundingClientRect().top;
    S.client = narrow.matches && S.client === d.v ? null : d.v;
    render();
    if (!narrow.matches) return;
    scrollBy({ top: button().getBoundingClientRect().top - top, behavior: 'instant' });
    unfold($('.client-detail'));
  },
  release(d) {
    S.released[d.v] = freeNoShows(d.v);
    render();
    toast('Horários grátis liberados.');
  },

  /* cenários */
  variant(d) {
    S.variant = d.v;
    render();
  },
  as(d) {
    const extra = {
      momento: 'Em transição',
      primeira: 'Sim',
      origem: 'LinkedIn',
      tema: 'Primeiros passos em programação',
    };
    S.me = null;
    if (S.draft.done) S.draft = { ...S.draft, slot: null, done: false };
    S.draft.form = { ...extra, ...PEOPLE[d.v] };
    S.draft.errors = {};
    if (S.draft.slot?.kind === 'free') return go('#/dados');
    S.pick = { ...newPick(), filter: 'free' };
    S.draft = { ...S.draft, service: 'mentoria', slot: null };
    keep = true;
    go('#/agendar/mentoria');
    toast(`Formulário preenchido como ${PEOPLE[d.v].name}. Escolha um horário grátis.`);
  },
  known(d) {
    S.me = `${d.v}@example.com`;
    if (!myBookings().length) return toast('Esse encontro foi cancelado. Use “Recomeçar do zero”.');
    S.draft.slot = null;
    go('#/agendar/mentoria');
  },
  notMe() {
    S.me = null;
    S.draft.slot = null;
    S.pick = newPick();
    render();
  },
  theme(d) {
    setTheme(d.v);
  },
  simTaken() {
    if (parseRoute().name !== '') {
      go('#/');
      return setTimeout(ACTIONS.simTaken, 700);
    }
    const li = $('[data-next="free"]');
    const slot = getSlots({ service: 'mentoria', kind: 'free', dur: 30 })[0];
    if (!li || !slot || li.classList.contains('taken')) return;
    $('.menu').open = false;
    li.classList.add('taken');
    li.querySelector('.tag').textContent = 'Reservado agora';
    li.querySelector('button').disabled = true;
    setTimeout(() => {
      addBooking({
        name: 'Paulo Reis',
        email: `paulo${S.nextId}@example.com`,
        service: 'mentoria',
        kind: 'free',
        dur: 30,
        price: 0,
        start: slot.start,
        form: { momento: 'Estudante', primeira: 'Sim', origem: 'LinkedIn' },
      });
      if (parseRoute().name !== '') return;
      render();
      $('[data-next="free"]')?.classList.add('arriving');
    }, 1500);
  },
  simPay() {
    const h = S.hold;
    if (!h || h.paid || h.expired) return;
    h.paid = true;
    if (parseRoute().name !== 'pix') return finishHold(h);
    render();
    $('#app h1')?.focus();
    setTimeout(() => S.hold === h && finishHold(h), 1600);
  },
  simExpire() {
    S.hold.expires = Date.now();
    tick();
  },
  openAs(d) {
    let b;
    if (d.v === 'late') {
      const start = Math.ceil((Date.now() + 6 * HOUR) / HOUR) * HOUR;
      b =
        S.bookings.find((x) => x.demoLate && x.status === 'confirmed') ||
        addBooking({
          ...PEOPLE.novo,
          service: 'aula',
          kind: 'aula',
          start,
          dur: 60,
          price: S.prices.aula,
          form: { tema: 'Git na prática' },
          demoLate: true,
        });
    } else {
      b = S.bookings.find(
        (x) =>
          x.kind === d.v && x.status === 'confirmed' && x.start - Date.now() > RULES.cancelLimit
      );
    }
    if (b) go(`#/gerenciar/${b.id}`);
    else toast('Não há encontro assim agora. Use “Recomeçar do zero”.');
  },
  toggleSlots() {
    S.noSlots = !S.noSlots;
    S.draft.slot = null;
    const name = parseRoute().name;
    if (['agendar', 'remarcar', ''].includes(name)) render();
    else go('#/agendar/mentoria');
  },
  clearAgenda() {
    S.bookings = S.bookings.filter((b) => b.status !== 'confirmed');
    S.marked = [];
    go('#/mentor/agenda');
  },
  reset() {
    landed = false;
    resetState();
    go('#/');
  },
};

function unfold(el) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.animate(
    [
      { opacity: 0, transform: 'translateY(-8px)' },
      { opacity: 1, transform: 'none' },
    ],
    { duration: 240, easing: EASE }
  );
}

function submitBlock({ from, to }) {
  const f = (S.blockForm = { from: from.value, to: to.value, error: '' });
  const s = parseDay(f.from);
  const e = f.to ? parseDay(f.to) : s;
  const today = startOfDay(Date.now());
  if (from.validity.badInput || to.validity.badInput) f.error = 'Confira a data digitada.';
  else if (!f.from) f.error = 'Escolha o dia que você quer bloquear.';
  else if (s < today) f.error = 'Escolha um dia a partir de hoje.';
  else if (e < s) f.error = 'O último dia precisa ser igual ou depois do primeiro.';
  else if (e > addDays(today, 365)) f.error = 'Dá para bloquear até um ano à frente.';
  if (f.error) {
    render();
    return $(s >= today && e !== s ? '#block-to' : '#block-from').focus();
  }
  addBlock(s, e);
  S.blockForm = { from: '', to: '', error: '' };
  render();
  toast(`${blockLabel({ s, e })}: sem novos agendamentos.`);
}

function finishHold({ expires, paid, ...data }) {
  finish(data);
}

/* ---------- eventos ---------- */
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#/"]');
  if (link && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
    const hash = link.getAttribute('href');
    if (link.closest('#protobar')) allowed = hash;
    else if (leaving(hash)) {
      e.preventDefault();
      return askLeave(hash, () => go(hash));
    }
  }
  const el = e.target.closest('[data-act]');
  const menu = $('.menu[open]');
  if (menu && !e.target.closest('.menu')) menu.open = false;
  if (!el || el.disabled) return;
  $('#toast').classList.remove('on');
  ACTIONS[el.dataset.act](el.dataset);
});
document.addEventListener('keydown', (e) => {
  const menu = $('.menu[open]');
  if (e.key === 'Escape' && menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  }
});
document.addEventListener('input', (e) => {
  const { model } = e.target.dataset;
  if (model) S.draft.form[model] = e.target.value;
});
document.addEventListener('change', (e) => {
  const { range } = e.target.dataset;
  if (!range) return;
  const [d, i, f] = range.split('.');
  S.availability[d][i][f] = e.target.value;
  render();
});
narrow.addEventListener('change', () => here.name === 'mentor' && render());
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.dataset.form === 'booking') return submitBooking();
  if (e.target.dataset.form === 'block') return submitBlock(e.target.elements);
  const premium = Number(e.target.premium.value);
  const aula = Number(e.target.aula.value);
  if (!(premium > 0) || !(aula > 0)) return toast('Os preços precisam ser maiores que zero.');
  S.prices = { premium, aula };
  render();
  toast('Preços salvos.');
});

/* ---------- segurar quem está no meio de um agendamento ----------
   Só há o que perder depois de escolher um horário. Voltar uma etapa dentro do fluxo é livre e
   mantém a escolha; sair dele, ou largar um Pix em aberto, pede confirmação. */
function atRisk() {
  const { slot, done } = S.draft;
  if (!slot) return null;
  if (here.name === 'remarcar') return 'remarcar';
  if (done) return null;
  if (here.name === 'pix') return S.hold && !S.hold.expired && !S.hold.paid ? 'pix' : null;
  return ['agendar', 'dados'].includes(here.name) ? 'agendar' : null;
}

function leaving(hash) {
  const risk = atRisk();
  const to = parseRoute(hash);
  const inside =
    (here.name === 'agendar' &&
      (to.name === 'dados' || (to.name === here.name && to.id === here.id))) ||
    (here.name === 'dados' &&
      (['dados', 'pix'].includes(to.name) || (to.name === 'agendar' && to.id === S.draft.service)));
  return inside ? null : risk;
}

let leaveTo = null;
$('#dialog').addEventListener('close', () => (leaveTo = null));
function askLeave(hash, proceed, reason = leaving(hash)) {
  const { slot } = S.draft;
  const when = `${fDay(slot.start).toLowerCase()}, às ${fTime(slot.start)}`;
  const copy = {
    agendar: {
      h: 'Sair sem agendar?',
      p: `Você escolheu ${when}, mas o encontro ainda não está marcado. Se sair agora, esse horário não fica reservado para você.`,
      stay: 'Continuar agendando',
      out: 'Sair sem agendar',
    },
    pix: {
      h: 'Sair do pagamento?',
      p: `Se sair agora, o horário de ${when} volta para a agenda. Se você já pagou, espere nesta tela: a confirmação aparece sozinha.`,
      stay: 'Continuar no pagamento',
      out: 'Sair do pagamento',
    },
    trocar: {
      h: 'Trocar o horário?',
      p: `Se trocar agora, o horário de ${when} volta para a agenda e este código Pix deixa de valer. Se você já pagou, espere nesta tela: a confirmação aparece sozinha.`,
      stay: 'Continuar no pagamento',
      out: 'Trocar horário',
    },
    remarcar: {
      h: 'Sair sem mudar o horário?',
      p: 'O novo horário ainda não foi confirmado. Se sair agora, seu encontro continua marcado como estava.',
      stay: 'Continuar a mudança',
      out: 'Manter como estava',
    },
  }[reason];
  leaveTo = () => {
    leaveTo = null;
    S.hold = null;
    // Do Pix de volta aos dados, a escolha continua valendo.
    if (parseRoute(hash).name !== 'dados') S.draft.slot = null;
    $('#dialog').close();
    proceed();
  };
  const d = $('#dialog');
  d.innerHTML = `<h2 id="dialog-title">${copy.h}</h2>
    <p>${copy.p}</p>
    <div class="row"><button class="btn primary" data-act="closeDialog" autofocus>${copy.stay}</button>
    <button class="btn" data-act="leave">${copy.out}</button></div>`;
  if (!d.open) d.showModal();
}

/* O voltar do navegador só avisa depois que já saiu. Por isso cada tela guarda a sua posição no
   histórico: dá para desfazer o passo, perguntar e, se for o caso, refazê-lo. */
let position = history.state?.i ?? 0;
history.replaceState({ i: position }, '');
let undoing = false;
window.addEventListener('hashchange', () => {
  if (undoing) {
    undoing = false;
    return;
  }
  const hash = location.hash;
  const known = history.state?.i;
  const step = known === undefined ? (swapped ? 0 : 1) : known - position;
  const pass = hash === allowed;
  allowed = null;
  swapped = false;
  if (!pass && step && leaving(hash)) {
    askLeave(hash, () => {
      if (known === undefined) return go(hash);
      allowed = hash;
      history.go(step);
    });
    undoing = true;
    history.go(-step);
    return;
  }
  position += step;
  history.replaceState({ i: position }, '');
  // Voltou dos dados para a escolha: o horário continua selecionado.
  if (here.name === 'dados' && parseRoute().name === 'agendar') keep = true;
  if ($('#dialog').open) $('#dialog').close();
  render(true);
});
// Recarregar ou fechar a aba: aqui o texto da pergunta é do navegador.
window.addEventListener('beforeunload', (e) => {
  if (atRisk()) e.preventDefault();
});

/* ---------- tema ---------- */
/* Trocar o tema é um amanhecer (ou anoitecer) no fundo da página: o céu passa atrás do texto, dos
   cartões e do jardim, que mudam de cor aos poucos na frente dele. Nada é redesenhado. */
const COLORS =
  'bg surface raised line control fg soft mark accent-ink halo wing leaf dusk ground light on-light action on-action action-hover bad good';
// Registradas como cor, as variáveis podem ser animadas (ver "troca de tema" em styles.css).
COLORS.split(' ').forEach((name) =>
  window.CSS?.registerProperty?.({
    name: `--${name}`,
    syntax: '<color>',
    inherits: true,
    initialValue: 'transparent',
  })
);
window.CSS?.registerProperty?.({
  name: '--day',
  syntax: '<number>',
  inherits: true,
  initialValue: '0',
});

let dawn = null;
function setTheme(v) {
  if (v === theme) return;
  theme = v;
  try {
    localStorage.setItem('firefly-theme', v);
  } catch {
    /* navegador sem armazenamento: vale só para esta visita */
  }
  const swap = () => {
    applyTheme();
    document
      .querySelectorAll('.themes [data-v]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === theme));
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
  const rising = v === 'light';
  if (dawn) {
    // Mudou de ideia no meio do caminho: o sol volta de onde está.
    dawn.schedule(rising, dawn.moves[0].currentTime);
    swap();
    dawn.moves.forEach((a) => a.reverse());
    return;
  }
  dawn = startDawn();
  dawn.schedule(rising, rising ? 0 : DAWN_MS);
  document.documentElement.dataset.fading = '';
  swap();
  if (!rising) dawn.moves.forEach((a) => a.reverse());
}

/* Nestes a luz atravessa: a versão do dia e a da noite ficam uma sobre a outra, e uma máscara
   com a borda suave descobre uma enquanto esconde a outra. */
const SWEPT = '.btn, .wordmark, .themes button, .slot';
const SWEEP_MS = 340;
function sweepTwin(el) {
  const twin = el.cloneNode(true);
  el.classList.add('sweep');
  twin.classList.add('sweep', 'twin');
  twin.setAttribute('aria-hidden', 'true');
  twin.tabIndex = -1;
  ['data-act', 'data-k', 'data-v', 'href'].forEach((name) => twin.removeAttribute(name));
  el.after(twin);
  const a = el.getBoundingClientRect();
  Object.assign(twin.style, { left: 0, top: 0, width: `${a.width}px`, height: `${a.height}px` });
  const b = twin.getBoundingClientRect();
  Object.assign(twin.style, { left: `${a.left - b.left}px`, top: `${a.top - b.top}px` });
  // Guarda a aparência do tema que está saindo; chamada antes de cada troca.
  const keep = () => {
    const css = getComputedStyle(el);
    COLORS.split(' ').forEach((n) =>
      twin.style.setProperty(`--${n}`, css.getPropertyValue(`--${n}`))
    );
    twin.style.color = css.color;
    if (el.ariaPressed) twin.ariaPressed = el.ariaPressed;
  };
  return { twin, keep };
}

/* Os elementos que mudam de cor por conta própria: o mais externo que pinta alguma coisa (texto,
   fundo ou desenho). O que está dentro dele acompanha. Só os que estão à vista. */
function paintedParts() {
  const parts = [];
  const root = getComputedStyle(document.documentElement);
  const inks = ['fg', 'soft'].map((n) => [n, root.getPropertyValue(`--${n}`)]);
  const walk = (el) => {
    const box = el.getBoundingClientRect();
    if (box.height && (box.bottom < -40 || box.top > innerHeight + 40)) return;
    const css = getComputedStyle(el);
    const paints =
      el.tagName === 'svg' ||
      el.matches('.themes button') || // o fundo só aparece depois do clique
      !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(css.backgroundColor) ||
      [...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
    if (!paints && parseFloat(css.borderTopWidth) + parseFloat(css.borderRightWidth) > 0)
      parts.push({ el, box, name: 'flip-line' });
    if (!paints) return [...el.children].forEach(walk);
    if (el.matches(SWEPT)) return parts.push({ el, box, name: 'sweep' });
    // A cor do texto costuma vir do body, que vira de uma vez: aqui ela passa a ser do elemento.
    const inherited = css.color === getComputedStyle(el.parentElement).color;
    const ink = inherited && inks.find(([, value]) => value === css.color)?.[0];
    parts.push({ el, box, name: 'flip', ink });
  };
  walk($('#app'));
  return parts;
}

/* Do dia (perto do horizonte) para a noite (no alto): cor e posição no degradê. */
const DAWN = [
  ['#ffedb8', 0],
  ['#ffdc85', 0.14],
  ['#ffbe3c', 0.3],
  ['#f3912b', 0.44],
  ['#d9541e', 0.57],
  ['#8f2f1c', 0.71],
  ['#451c1a', 0.85],
  ['#0f0f10', 1],
];
const DAWN_MS = 1500;
const DAWN_EASE = [0.45, 0.05, 0.55, 0.95];
const FLIP_MS = 160; // igual ao --flip de styles.css
const FLIP_AT = 0.57; // ponto do degradê em que texto claro e escuro se leem igualmente bem

/* Em que instante o movimento chega a uma fração do caminho (o inverso da curva acima). */
function timeAt(progress) {
  const [x1, y1, x2, y2] = DAWN_EASE;
  const curve = (u, a, b) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u ** 2 * b + u ** 3;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (curve(mid, y1, y2) < progress) lo = mid;
    else hi = mid;
  }
  return curve(lo, x1, x2) * DAWN_MS;
}

function startDawn() {
  const w = innerWidth;
  const h = innerHeight;
  const button = $('.themes [data-v="light"]').getBoundingClientRect();
  const sun = { x: button.left + button.width / 2, y: button.top + button.height / 2 };

  // Um céu mais alto que a janela, em arco, que sobe inteiro: começa na noite e termina no dia.
  const depth = w / 2; // centro do arco, abaixo da borda de baixo
  const day = Math.hypot(w / 2, h + depth);
  const glow = h * 1.1;
  const height = day + glow - depth + h;

  const sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  sky.innerHTML = '<canvas class="air"></canvas><div class="disc"></div>';
  const [air, disc] = sky.children;
  // Pintado em um quarto do tamanho e esticado: o degradê não tem detalhe a perder e gasta
  // bem menos memória de vídeo no celular.
  const k = 1 / 4;
  air.width = Math.ceil(w * k);
  air.height = Math.ceil(height * k);
  air.style.height = `${height}px`;
  const ctx = air.getContext('2d');
  const center = [(w / 2) * k, (height + depth) * k];
  const fill = ctx.createRadialGradient(...center, day * k, ...center, (day + glow) * k);
  DAWN.forEach(([color, at]) => fill.addColorStop(at, color));
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, air.width, air.height);
  document.body.prepend(sky);

  // O sol sobe quase reto e só depois se inclina até o botão, onde encolhe e some no ícone.
  const start = { x: w / 2, y: h + 80 };
  const bend = { x: w / 2, y: sun.y + (h - sun.y) * 0.1 };
  const at = (t, k) => (1 - t) ** 2 * start[k] + 2 * (1 - t) * t * bend[k] + t ** 2 * sun[k];
  const path = Array.from({ length: 31 }, (_, i) => {
    const t = i / 30;
    return {
      transform: `translate(${at(t, 'x')}px, ${at(t, 'y')}px) scale(${1 - 0.75 * t ** 3})`,
      opacity: t > 0.9 ? (1 - t) * 10 : 1,
    };
  });
  const timing = {
    duration: DAWN_MS,
    easing: `cubic-bezier(${DAWN_EASE})`,
    fill: 'both',
  };
  const moves = [
    air.animate({ transform: ['none', `translateY(${h - height}px)`] }, timing),
    disc.animate(path, timing),
  ];

  // Quando a cor de virada do céu passa por um ponto da tela, contando a partir da noite.
  const ring = day + glow * FLIP_AT;
  const passes = (x, y) => {
    const up = height + depth - y - Math.sqrt(Math.max(0, ring ** 2 - (x - w / 2) ** 2));
    return timeAt(Math.min(1, Math.max(0, up / (height - h))));
  };
  const garden = $('.hero')?.getBoundingClientRect().bottom;
  const parts = paintedParts().map((part) => {
    const { el, box } = part;
    // Grama, painel e chão são uma silhueta só: viram juntos.
    const y = el.closest('.scene') && el.matches('.grass, .night') ? garden - 48 : null;
    return { ...part, at: passes(box.left + box.width / 2, y ?? box.top + box.height / 2) };
  });
  const swept = parts.filter((part) => part.name === 'sweep');
  const flipped = parts.filter((part) => part.name !== 'sweep');
  swept.forEach((part) => {
    Object.assign(part, sweepTwin(part.el));
    const { box, at, el, twin } = part;
    const edge = (ms) => Math.min(1, Math.max(0, (at + ms) / DAWN_MS));
    const frames = [
      { '--day': 0, offset: 0 },
      { '--day': 0, offset: edge(-SWEEP_MS / 2) },
      { '--day': 1, offset: edge(SWEEP_MS / 2) },
      { '--day': 1, offset: 1 },
    ];
    // O dia entra pelo lado de onde vem o sol, um pouco de baixo.
    const from = box.left + box.width / 2 <= w / 2 + 1 ? '-70deg' : '70deg';
    [el, twin].forEach((e) => {
      e.style.setProperty('--sun-from', from);
      moves.push(e.animate(frames, { duration: DAWN_MS, fill: 'both' }));
    });
  });
  flipped.forEach(({ el, name, ink }) => {
    el.classList.add(name);
    if (ink) el.style.color = `var(--${ink})`;
  });
  const schedule = (rising, now) => {
    swept.forEach((part) => part.keep());
    flipped.forEach(({ el, at }) => {
      const wait = (rising ? at - now : now - at) - FLIP_MS / 2;
      const last = DAWN_MS - FLIP_MS - 20;
      el.style.setProperty('--wait', `${Math.min(last, Math.max(-FLIP_MS / 2, wait))}ms`);
    });
  };

  moves[0].onfinish = () => {
    sky.remove();
    dawn = null;
    delete document.documentElement.dataset.fading;
    moves.forEach((a) => a.cancel());
    swept.forEach(({ el, twin }) => {
      twin.remove();
      el.classList.remove('sweep');
      el.style.removeProperty('--sun-from');
    });
    flipped.forEach(({ el, name, ink }) => {
      el.classList.remove(name);
      el.style.removeProperty('--wait');
      if (ink) el.style.color = '';
    });
  };
  return { moves, schedule };
}

resetState();
render(true);
