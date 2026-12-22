/* Telas do mentor */
const narrow = matchMedia('(max-width: 860px)');
// No celular o menu vira uma barra embaixo, com ícone: os nomes precisam ser curtos.
const icon = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const ADMIN_NAV = [
  ['agenda', 'Agenda', icon('<path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5" />')],
  ['disponibilidade', 'Horários', icon('<circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 3" />')],
  [
    'alunos',
    'Alunos',
    icon(
      '<circle cx="9" cy="8" r="4" /><path d="M2 20a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8M19 14a7 7 0 0 1 3 6" />'
    ),
  ],
  ['servicos', 'Preços', icon('<path d="M3 4h9l9 9-8 8-10-9z" /><circle cx="8" cy="9" r="1" />')],
  ['relatorios', 'Relatórios', icon('<path d="M4 20h16M7 16v-5M12 16V5M17 16V9" />')],
];
const toMark = () =>
  S.bookings.filter((b) => b.status === 'confirmed' && b.start < Date.now()).length;
const markBadge = () => {
  const n = toMark();
  return n
    ? `<span class="badge"><span aria-hidden="true">${n}</span><span class="sr">, ${n} ${n === 1 ? 'presença' : 'presenças'} para marcar</span></span>`
    : '';
};

const adminShell = (page, title, sub, body) => `
  <div class="admin">
    <nav class="side" aria-label="Área do mentor">
      <div class="side-top"><a class="brand" href="#/mentor/agenda">${wordmark}</a>${themePicker()}</div>
      <ul>${ADMIN_NAV.map(
        ([k, l, svg]) =>
          `<li><a href="#/mentor/${k}" ${k === page ? 'aria-current="page"' : ''}>${svg}<span>${l}</span>${k === 'agenda' ? markBadge() : ''}</a></li>`
      ).join('')}</ul>
    </nav>
    <main id="main"><h1 tabindex="-1">${title}</h1><p class="sub">${sub}</p>${body}</main>
  </div>`;

const answers = (b) => {
  const labels = {
    momento: 'Momento',
    primeira: 'Primeira vez',
    origem: 'Como ficou sabendo',
    motivacao: 'Motivação',
    tema: 'Tema da aula',
  };
  return Object.entries(labels)
    .filter(([k]) => b.form[k])
    .map(([k, l]) => `<div><dt>${l}</dt><dd>${esc(b.form[k])}</dd></div>`)
    .join('');
};
const kindTag = (b) =>
  `<span class="tag ${b.kind}">${KIND[b.kind]}${b.price ? `, ${fMoney(b.price)}` : ''}</span>`;

/* ---------- agenda ---------- */
const daysAway = (t) => {
  const n = Math.round((startOfDay(t) - startOfDay(Date.now())) / DAY);
  return n === 0 ? 'Hoje' : n === 1 ? 'Amanhã' : `Daqui a ${n} dias`;
};
// O próximo encontro já vem com as respostas abertas: é o que o mentor lê para se preparar.
const nextMeeting = (b) => `
  <section class="panel night upnext" aria-labelledby="h-next">
    <div class="upnext-main">
      <h2 id="h-next">Próximo encontro</h2>
      <p class="upnext-when"><strong>${daysAway(b.start)}, às ${fTime(b.start)}</strong>
        <span>${fDay(b.start)}, até ${fTime(b.start + b.dur * MIN)}</span></p>
      <div class="upnext-who"><strong>${esc(b.name)}</strong>${kindTag(b)}</div>
      <button class="btn small danger" data-act="askCancel" data-by="mentor" data-id="${b.id}">Cancelar</button>
    </div>
    <dl class="upnext-facts"><div><dt>E-mail</dt><dd>${esc(b.email)}</dd></div>${answers(b)}</dl>
  </section>`;

function viewAgenda() {
  const now = Date.now();
  const sorted = [...S.bookings].sort((a, b) => a.start - b.start);
  const pending = sorted.filter(
    (b) => (b.status === 'confirmed' && b.start < now) || S.marked.includes(b.id)
  );
  const upcoming = sorted.filter((b) => b.status === 'confirmed' && b.start >= now);
  const days = new Map();
  const [next, ...later] = upcoming;
  later.forEach((b) => {
    const d = startOfDay(b.start);
    days.set(d, [...(days.get(d) || []), b]);
  });
  const left = pending.filter((b) => b.status === 'confirmed').length;

  return adminShell(
    'agenda',
    'Agenda',
    `${upcoming.length || 'Nenhum'} ${upcoming.length < 2 ? 'encontro marcado' : 'encontros marcados'}${left ? ` e ${left} aguardando presença` : ''}.`,
    `${next ? nextMeeting(next) : ''}${
      pending.length
        ? `<section class="block"><h2>Quem compareceu?</h2><ul class="list">${pending
            .map(
              (
                b
              ) => `<li class="item"><div class="time"><strong>${fTime(b.start)}</strong><small>${fShort(b.start)}</small></div>
              <div class="who"><strong>${esc(b.name)}</strong>${kindTag(b)}</div>
              ${
                b.status === 'confirmed'
                  ? `<div class="row"><button class="btn small" data-act="mark" data-k="a${b.id}" data-id="${b.id}" data-v="attended">Compareceu</button><button class="btn small" data-act="mark" data-k="n${b.id}" data-id="${b.id}" data-v="noshow">Faltou</button></div>`
                  : `<div class="row"><span class="state ${b.status}">${b.status === 'attended' ? 'Compareceu' : 'Faltou'}</span><button class="link" data-act="unmark" data-k="a${b.id}" data-id="${b.id}">Desfazer</button></div>`
              }</li>`
            )
            .join('')}</ul></section>`
        : ''
    }
    ${
      next
        ? ''
        : `<section class="block"><h2>Próximos encontros</h2>${noticeBox(
            'vazia',
            `<h3>Sua agenda está livre</h3><p>Quando alguém agendar, o encontro aparece aqui. Enquanto isso, confira se os seus horários estão abertos.</p>
            <a class="btn" href="#/mentor/disponibilidade">Ver horários</a>`
          )}</section>`
    }
    ${
      later.length
        ? `<section class="block"><h2>Encontros seguintes</h2>${[...days]
            .map(
              ([d, list]) =>
                `<h3 class="dayhead">${fDay(d)}</h3><ul class="list">${list
                  .map(
                    (
                      b
                    ) => `<li class="item"><div class="time"><strong>${fTime(b.start)}</strong><small>até ${fTime(b.start + b.dur * MIN)}</small></div>
              <div class="who"><strong>${esc(b.name)}</strong>${kindTag(b)}
                <details><summary>Ver respostas</summary><dl class="facts"><div><dt>E-mail</dt><dd>${esc(b.email)}</dd></div>${answers(b)}</dl></details></div>
              <div class="row"><button class="btn small danger" data-act="askCancel" data-by="mentor" data-id="${b.id}">Cancelar</button></div></li>`
                  )
                  .join('')}</ul>`
            )
            .join('')}</section>`
        : ''
    }`
  );
}

/* ---------- disponibilidade ---------- */
const TIMES = Array.from({ length: 31 }, (_, i) => toHHMM(7 * 60 + i * 30));
const blockLabel = ({ s, e }) => {
  if (s === e) return fDay(s);
  const [a, b] = [new Date(s), new Date(e)];
  const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  return `${sameMonth ? fDate(s).split(' ')[0] : fDate(s)} a ${fDate(e)}`;
};
function blockSection() {
  const { from, to, error } = S.blockForm;
  const today = startOfDay(Date.now());
  const limits = `min="${toDayValue(today)}" max="${toDayValue(addDays(today, 365))}"`;
  const bad = error ? 'aria-invalid="true" aria-describedby="block-error"' : '';
  return `<section class="panel blocks" aria-labelledby="h-block">
    <h2 id="h-block">Dias sem atendimento</h2>
    <p class="hint">Feriado, viagem ou folga: nesses dias ninguém consegue agendar.</p>
    <form data-form="block" novalidate class="block-form">
      <div class="field"><label for="block-from">Dia</label><input id="block-from" data-k="block-from" name="from" type="date" ${limits} value="${from}" ${bad} /></div>
      <div class="field"><label for="block-to">Até (opcional)</label><input id="block-to" data-k="block-to" name="to" type="date" ${limits} value="${to}" ${bad} /></div>
      <button class="btn primary" data-k="block-add">Bloquear</button>
      ${error ? `<span class="error" id="block-error" role="alert">${error}</span>` : ''}
    </form>
    ${
      S.blocks.length
        ? `<ul class="block-list">${S.blocks
            .map((b, i) => {
              const n = bookingsWithin(b).length;
              return `<li><div><strong>${blockLabel(b)}</strong>${
                n
                  ? `<small>${n === 1 ? '1 encontro já marcado continua valendo' : `${n} encontros já marcados continuam valendo`}. <a href="#/mentor/agenda">Ver na agenda</a></small>`
                  : ''
              }</div><button class="link" data-act="unblock" data-i="${i}" aria-label="Desbloquear ${blockLabel(b)}">Desbloquear</button></li>`;
            })
            .join('')}</ul>`
        : ''
    }
  </section>`;
}
const daySummary = (ranges, errors) =>
  errors.some(Boolean)
    ? '<span class="error">Revise os horários</span>'
    : ranges
        .map((r) => `<span>${r.s} às ${r.e}, ${r.k === 'free' ? 'grátis' : 'premium'}</span>`)
        .join('') || '<span>Sem atendimento</span>';

function viewAvailability() {
  const order = [1, 2, 3, 4, 5, 6, 0];
  let free = 0;
  let premium = 0;
  order.forEach((d) =>
    windowsFor(d, 'mentoria').forEach((w) => {
      const n = Math.floor((w.e - w.s) / 30);
      if (w.k === 'free') free += n;
      else premium += n;
    })
  );
  const pct = (m) => ((m - 420) / (22 * 60 - 420)) * 100;
  const select = (d, i, f, v) =>
    `<select aria-label="${f === 's' ? 'Início' : 'Fim'}, ${WEEKDAYS[d]}" data-range="${d}.${i}.${f}" data-k="r${d}.${i}.${f}">${TIMES.map((t) => `<option ${t === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;

  return adminShell(
    'disponibilidade',
    'Horários',
    `Sua semana abre até <strong>${free}</strong> mentorias grátis e <strong>${premium}</strong> em horário premium. As aulas usam as mesmas faixas.`,
    `<p class="hint">As mudanças valem na hora para novos agendamentos. O que já está marcado não muda.</p>
    ${blockSection()}
    <h2 class="week-title">Sua semana</h2>
    <div class="weekplan">${order
      .map((d) => {
        const ranges = S.availability[d];
        const errors = rangeErrors(ranges);
        return `<section class="plan">
          ${
            narrow.matches
              ? `<h3><button class="plan-toggle" data-act="dayToggle" data-k="day${d}" data-d="${d}" aria-expanded="${S.openDays.includes(d)}" aria-controls="plan-${d}"><span class="plan-name">${WEEKDAYS[d]}</span><span class="plan-sum">${daySummary(ranges, errors)}</span></button></h3>`
              : `<h3>${WEEKDAYS[d]}</h3>`
          }
          <div class="plan-body" id="plan-${d}" ${narrow.matches && !S.openDays.includes(d) ? 'hidden' : ''}>
            <div class="bar" aria-hidden="true">${ranges
              .map((r, i) =>
                errors[i]
                  ? ''
                  : `<i class="${r.k}" style="left:${pct(toMin(r.s))}%;width:${pct(toMin(r.e)) - pct(toMin(r.s))}%"></i>`
              )
              .join('')}</div>
            <div class="bar-scale" aria-hidden="true"><span>7h</span><span>12h</span><span>17h</span><span>22h</span></div>
            ${
              ranges
                .map(
                  (r, i) => `<div class="range">
                <div class="range-time">${select(d, i, 's', r.s)}<span>às</span>${select(d, i, 'e', r.e)}</div>
                <div class="seg small" role="group" aria-label="Tipo da faixa">${[
                  ['free', 'Grátis'],
                  ['premium', 'Premium'],
                ]
                  .map(
                    ([k, l]) =>
                      `<button data-act="rangeKind" data-k="k${d}.${i}.${k}" data-d="${d}" data-i="${i}" data-v="${k}" aria-pressed="${r.k === k}">${l}</button>`
                  )
                  .join('')}</div>
                <button class="link" data-act="rangeDel" data-d="${d}" data-i="${i}" aria-label="Remover faixa de ${r.s} às ${r.e}, ${WEEKDAYS[d]}">Remover</button>
                ${errors[i] ? `<span class="error">${errors[i]}</span>` : ''}
              </div>`
                )
                .join('') || '<p class="muted">Sem atendimento.</p>'
            }
            <button class="link" data-act="rangeAdd" data-k="add${d}" data-d="${d}">Adicionar faixa</button>
          </div></section>`;
      })
      .join('')}</div>`
  );
}

/* ---------- serviços ---------- */
function viewServices() {
  const p = S.prices;
  return adminShell(
    'servicos',
    'Preços',
    'Quem já agendou mantém o preço que pagou.',
    `<form data-form="prices" novalidate class="cards2">
      <section class="panel"><h2>Mentoria de carreira</h2>
        <dl class="facts"><div><dt>Duração</dt><dd>30 minutos</dd></div><div><dt>Horário grátis</dt><dd>${fMoney(0)}</dd></div></dl>
        <div class="field"><label for="p-premium">Preço no horário premium (R$)</label><input id="p-premium" name="premium" type="number" min="1" step="0.01" inputmode="decimal" value="${p.premium}" /></div>
      </section>
      <section class="panel"><h2>Aula particular</h2>
        <dl class="facts"><div><dt>Duração</dt><dd>1, 2 ou 3 horas</dd></div><div><dt>Totais hoje</dt><dd>${[1, 2, 3].map((h) => fMoney(p.aula * h)).join(', ')}</dd></div></dl>
        <div class="field"><label for="p-aula">Preço por hora (R$)</label><input id="p-aula" name="aula" type="number" min="1" step="0.01" inputmode="decimal" value="${p.aula}" /></div>
      </section>
      <div><button class="btn primary">Salvar preços</button></div>
    </form>`
  );
}

/* ---------- alunos (prévia) ---------- */
const STATUS = {
  confirmed: 'Marcado',
  attended: 'Compareceu',
  noshow: 'Faltou',
  canceled: 'Cancelado',
  canceledByMentor: 'Cancelado por você',
};
const clientDetail = (cur) => `<li class="client-detail panel" aria-live="polite">
        <h2>${esc(cur.name)}</h2><p class="muted">${esc(cur.email)}</p>
        <dl class="nums"><div><dt>Compareceu</dt><dd>${cur.done}</dd></div><div><dt>Faltou</dt><dd>${cur.missed}</dd></div><div><dt>Pagou</dt><dd>${fMoney(cur.paid)}</dd></div></dl>
        ${cur.blocked ? `<div class="note"><p>Só agenda horário pago, por causa das faltas em mentorias grátis.</p><button class="btn small" data-act="release" data-v="${esc(cur.email)}">Liberar horários grátis</button></div>` : ''}
        <h3>Histórico</h3>
        <ul class="history">${cur.list
          .map(
            (b) =>
              `<li><span>${fmt(b.start, { day: '2-digit', month: '2-digit', year: 'numeric' })}</span><span>${KIND[b.kind]}</span><span class="state ${b.status}">${STATUS[b.status]}</span></li>`
          )
          .join('')}</ul>
        ${answers(cur.list[0]) ? `<h3>Últimas respostas</h3><dl class="facts">${answers(cur.list[0])}</dl>` : ''}
      </li>`;
function viewClients() {
  const emails = [...new Set(S.bookings.map((b) => norm(b.email)))];
  const people = emails
    .map((email) => {
      const list = byEmail(email).sort((a, b) => b.start - a.start);
      return {
        email,
        name: list[0].name,
        list,
        done: list.filter((b) => b.status === 'attended').length,
        missed: list.filter((b) => b.status === 'noshow').length,
        paid: list.filter((b) => !b.refund).reduce((s, b) => s + b.price, 0),
        blocked: isBlocked(email),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  // No celular os detalhes abrem logo abaixo do nome; no computador, ao lado, sempre com alguém.
  const cur = people.find((p) => p.email === S.client) || (narrow.matches ? null : people[0]);
  return adminShell(
    'alunos',
    'Alunos',
    'Prévia para validar o conteúdo da tela.',
    `<ul class="clients" style="--n:${people.length}">${people
      .map(
        (
          p
        ) => `<li><button class="client" data-act="client" data-k="c${esc(p.email)}" data-v="${esc(p.email)}" ${narrow.matches ? 'aria-expanded' : 'aria-pressed'}="${p === cur}">
            <strong>${esc(p.name)}</strong><small>${p.blocked ? 'Grátis pausado por faltas' : `${p.list.length} ${p.list.length === 1 ? 'encontro' : 'encontros'}`}</small></button></li>${p === cur ? clientDetail(cur) : ''}`
      )
      .join('')}</ul>`
  );
}

/* ---------- relatórios (prévia) ---------- */
function viewReports() {
  const bars = (title, rows, unit) => {
    const max = Math.max(...rows.map((r) => r[1]));
    return `<section class="panel"><h2>${title}</h2><table class="bars"><tbody>${rows
      .map(
        ([l, v]) =>
          `<tr title="${l}: ${unit(v)}"><th scope="row">${l}</th><td><i style="--w:${(v / max) * 100}%"></i></td><td>${unit(v)}</td></tr>`
      )
      .join('')}</tbody></table></section>`;
  };
  return adminShell(
    'relatorios',
    'Relatórios',
    'Prévia com números fictícios, só para validar o que vale a pena acompanhar.',
    `<dl class="nums big"><div><dt>Recebido por Pix no mês</dt><dd>${fMoney(1225)}</dd></div><div><dt>Encontros realizados</dt><dd>38</dd></div><div><dt>Taxa de faltas</dt><dd>8%</dd></div></dl>
    <div class="cards2">
      ${bars(
        'Encontros por tipo',
        [
          ['Mentoria grátis', 19],
          ['Mentoria premium', 11],
          ['Aula particular', 8],
        ],
        (v) => v
      )}
      ${bars(
        'Como ficaram sabendo',
        [
          ['LinkedIn', 14],
          ['Indicação', 8],
          ['Instagram', 5],
          ['YouTube', 3],
        ],
        (v) => v
      )}
    </div>`
  );
}
