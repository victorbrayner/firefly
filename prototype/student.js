/* Telas do aluno */
const fireflyMark = `<svg viewBox="0 0 32 24"><ellipse cx="8" cy="10" rx="8" ry="3.8" transform="rotate(32 8 10)" /><ellipse cx="24" cy="10" rx="8" ry="3.8" transform="rotate(-32 24 10)" /><circle cx="16" cy="18" r="4.4" /></svg>`;
/* Assinatura: o pingo do "i" é o vaga-lume. */
const wordmark = `<span class="wordmark" aria-hidden="true">F<span class="wm-i">ı${fireflyMark}</span>refly</span><span class="sr">Firefly</span>`;

const THEMES = [
  [
    'light',
    'Tema claro',
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>',
  ],
  ['dark', 'Tema escuro', '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'],
];
const themePicker = () =>
  `<div class="themes" role="group" aria-label="Tema">${THEMES.map(
    ([k, label, icon]) =>
      `<button data-act="theme" data-k="t${k}" data-v="${k}" aria-pressed="${theme === k}" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg></button>`
  ).join('')}</div>`;

/* Encontros já marcados da pessoa reconhecida */
const myBanner = () => {
  const mine = myBookings();
  if (!mine.length) return '';
  return `<section class="mine" aria-label="Seus encontros marcados">
    ${mine
      .map(
        (b, i) => `<div><p><small>Você já tem um encontro marcado</small>
        <strong>${fDay(b.start)}, às ${fTime(b.start)}</strong><span>${KIND[b.kind]}</span></p>
        <span class="row"><a class="btn small" href="#/gerenciar/${b.id}">Mudar ou cancelar</a>${i === mine.length - 1 ? '<button class="link" data-act="notMe">Não é você?</button>' : ''}</span></div>`
      )
      .join('')}
  </section>`;
};

const footEnd = (
  text = 'Já agendou? Use o link que está no seu e-mail para mudar ou cancelar.'
) => `<div class="foot-end">
    <p>${text}</p>
    <nav aria-label="Contato">
      <a href="https://www.instagram.com/victorbrynr" target="_blank" rel="noopener">Instagram</a>
      <a href="https://www.linkedin.com/in/victorbrayner" target="_blank" rel="noopener">LinkedIn</a>
      <a href="mailto:${CONTACT}">E-mail</a>
    </nav>
  </div>`;
const HELP = 'Ficou alguma dúvida? Escreva para mim.';

/* Fora da página inicial, o jardim é só o chão: grama baixa e o rodapé, sem vaga-lumes.
   "garden" é para quando a própria tela já traz o jardim. */
const studentShell = (body, { narrow, home, garden, foot } = {}) => `
  <header class="top">
    <a class="brand" href="#/">${wordmark}</a>
    ${themePicker()}
  </header>
  <main class="wrap ${narrow ? 'narrow' : ''} ${home ? 'home' : ''}" id="main">${body}</main>
  ${
    home
      ? ''
      : `<footer class="foot floor night bleed ${garden ? 'joined' : ''}">
    ${garden ? '' : grass('far', 72, 7) + grass('near', 44, 23)}
    <div>${footEnd(foot)}</div>
  </footer>`
  }`;

/* O vaga-lume anda pelos passos: é o indicador de progresso. */
let lastProgress = 0;
function steps(current, paid = S.draft.service === 'aula' || S.draft.slot?.kind === 'premium') {
  const list = paid
    ? ['Horário', 'Seus dados', 'Pix', 'Pronto']
    : ['Horário', 'Seus dados', 'Pronto'];
  const index = list.indexOf(current);
  const pct = (index / (list.length - 1)) * 100;
  const from = lastProgress;
  lastProgress = pct;
  return `
    <nav class="steps" aria-label="Etapas do agendamento">
      <div class="steps-track" aria-hidden="true">
        <span class="steps-fill" style="--from:${from}%;--to:${pct}%"></span>
        <span class="steps-dot" style="--from:${from}%;--to:${pct}%"></span>
      </div>
      <ol>${list
        .map(
          (s, i) =>
            `<li style="--at:${i / (list.length - 1)}" ${i === index ? 'aria-current="step"' : ''}>${s}</li>`
        )
        .join('')}</ol>
    </nav>`;
}

/* Grama desenhada por código. É um azulejo de tamanho fixo que se repete: em telas largas
   aparecem mais folhas, e nenhuma é esticada ou cortada. */
const GRASS = {};
const grass = (name, height, seed) => (GRASS[name + height] ??= drawGrass(name, height, seed));
function drawGrass(name, height, seed) {
  const tile = 1200;
  const blades = 150;
  let n = seed;
  const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const f = (v) => v.toFixed(1);
  let d = '';
  for (let i = 0; i < blades; i++) {
    const x = ((i + rnd()) / blades) * tile;
    const h = height * (0.3 + rnd() ** 1.6 * 0.68);
    const lean = (rnd() - 0.5) * 30;
    const w = 5 + rnd() * 5;
    // As folhas da borda são repetidas do outro lado para a emenda não aparecer.
    const copies = [0, x < 40 ? tile : 0, x > tile - 40 ? -tile : 0].filter((v, k) => !k || v);
    copies.forEach((shift) => {
      const c = x + shift;
      d += `M${f(c - w)} ${height}Q${f(c)} ${f(height - h * 0.5)} ${f(c + lean)} ${f(height - h)}Q${f(c + w * 0.8)} ${f(height - h * 0.4)} ${f(c + w)} ${height}Z`;
    });
  }
  return `<svg class="grass ${name}" width="100%" height="${height}" aria-hidden="true"><defs><pattern id="g-${name}" width="${tile}" height="${height}" patternUnits="userSpaceOnUse"><path d="${d}" /></pattern></defs><rect width="100%" height="${height}" fill="url(#g-${name})" /></svg>`;
}

/* Dez vaga-lumes por jardim. Os seis primeiros já cobrem a largura: são os do celular. */
const FLIES = [
  [4, 20],
  [27, 46],
  [46, 14],
  [71, 40],
  [95, 12],
  [59, 58],
  [16, 62],
  [37, 28],
  [82, 60],
  [53, 36],
];
const fireflies = () =>
  `<div class="flies" aria-hidden="true">${FLIES.map(
    ([x, y], i) =>
      `<i style="left:${x}%;top:${y}px;animation-duration:${11 + (i % 4) * 2}s,${4 + (i % 3) * 0.9}s;animation-delay:${-i * 2.3}s,${-i * 1.1}s"></i>`
  ).join('')}</div>`;

/* Desenhos feitos pelo rastro do vaga-lume, um para cada perfil. */
const trailArt = (path, x, y, extra = '') =>
  `<svg class="art" viewBox="0 0 160 96" aria-hidden="true">${extra}<path class="art-trail" d="${path}" /><circle class="art-halo" cx="${x}" cy="${y}" r="10" /><circle class="art-light" cx="${x}" cy="${y}" r="5" /></svg>`;
const AUDIENCE = [
  [
    'vem de outra área e quer conhecer TI',
    trailArt(
      'M30 70C36 14 104 4 128 52',
      130,
      60,
      '<circle class="art-line" cx="28" cy="78" r="8" /><circle class="art-line" cx="130" cy="60" r="20" />'
    ),
  ],
  [
    'já começou a estudar, mas se perde com tanto conteúdo na internet',
    trailArt(
      'M14 60C34 6 84 14 74 50S26 84 40 44 104 12 102 52 58 88 66 56 118 40 144 26',
      146,
      25
    ),
  ],
  [
    'está começando como dev e quer conversar sobre o dia a dia',
    trailArt('M50 22L22 48L50 74M94 16L68 80M112 22L140 48L112 74', 112, 74),
  ],
  [
    'só tem curiosidade, e tudo bem',
    trailArt('M54 34C54 4 108 4 108 34C108 54 80 48 80 68', 80, 85),
  ],
];

/* Uma palavra por elemento: na troca de tema, cada uma muda quando o céu passa por ela. */
const words = (text) =>
  text
    .split(' ')
    .map((w) => `<span>${w}</span>`)
    .join(' ');

/* O mesmo rastro conta o que houve em cada aviso. */
const NOTICE_ART = {
  // uma página de calendário com um dia aceso
  aberta: trailArt('M40 22H120V84H40ZM40 40H120', 101, 62),
  // uma volta de relógio que ainda não fechou
  intervalo: trailArt(
    'M80 14A34 34 0 1 1 46 48',
    46,
    48,
    '<path class="art-line" d="M80 28V48L94 56" />'
  ),
  // pausa
  faltas: trailArt('M56 18H72V78H56ZM88 78V18H104V78Z', 104, 78),
  // ampulheta no fim
  tempo: trailArt('M54 14H106L54 82H106L54 14', 80, 74),
  // lua: a agenda descansando
  vazia: trailArt('M92 14A35 35 0 1 0 114 62A30 30 0 0 1 92 14', 120, 28),
};
const noticeBox = (art, body) =>
  `<div class="panel empty with-art"><div class="art-tile night">${NOTICE_ART[art]}</div><div class="empty-text">${body}</div></div>`;

/* ---------- 1. página inicial ---------- */
function viewHome() {
  S.pick.minFree = 0;
  const first = (service, kind, dur) => getSlots({ service, kind, dur })[0];
  const next = [
    ['mentoria', 'free', hasOpenFree() ? null : first('mentoria', 'free', 30)],
    ['mentoria', 'premium', first('mentoria', 'premium', 30)],
    ['aula', 'aula', first('aula', 'aula', 60)],
  ].filter((n) => n[2]);
  const free = next.find(([, kind]) => kind === 'free')?.[2];

  const week = getSlots({ service: 'mentoria', kind: 'free', dur: 30 }).filter(
    (s) => s.start < Date.now() + 7 * DAY
  ).length;

  return studentShell(
    `
    ${myBanner()}
    <div class="scene">
    <section class="hero">
      ${grass('far', 132, 7)}
      ${grass('near', 84, 23)}
      <div class="hero-text">
        <h1 tabindex="-1">${words('Uma pequena luz para a sua carreira em')} <span>TI</span><i class="stop" aria-hidden="true"></i></h1>
        <p class="lead">Converse comigo por 30 minutos, de graça, ou marque uma aula particular. Tudo online, sem criar conta.</p>
        <div class="row">
          <a class="btn primary" href="#/agendar/mentoria">Agendar mentoria grátis</a>
          <a class="btn" href="#/agendar/aula">Agendar aula</a>
        </div>
      </div>
      <div class="next night">
        ${fireflies()}
        <h2><i class="pulse" aria-hidden="true"></i>Próximos horários livres</h2>
        ${
          week && !hasOpenFree()
            ? `<p class="left" aria-live="polite">${week === 1 ? 'Resta <strong>1 horário grátis</strong>' : `Restam <strong>${week} horários grátis</strong>`} nos próximos 7 dias</p>`
            : ''
        }
        ${
          next.length
            ? `<ul>${next
                .map(
                  ([service, kind, s]) => `
              <li data-next="${kind}"><button class="next-item" data-act="quick" data-service="${service}" data-start="${s.start}" data-kind="${kind}">
                <span><strong>${fDay(s.start)}, ${fTime(s.start)}</strong><small>${KIND[kind]}</small></span>
                <span class="tag ${kind}">${kind === 'aula' ? `${fMoney(S.prices.aula)}/h` : fPrice(priceOf(kind, 30))}</span>
              </button></li>`
                )
                .join('')}</ul>`
            : '<p>A agenda está cheia nos próximos 30 dias.</p>'
        }
      </div>
    </section>

    <div class="dusk night bleed" aria-hidden="true">
      ${grass('ground', 72, 41)}
      ${fireflies()}
    </div>
    <section class="for-you night bleed" aria-labelledby="h-for">
      <h2 id="h-for">A mentoria é para você que</h2>
      <ul>${AUDIENCE.map(([text, art]) => `<li>${art}<p>${text}</p></li>`).join('')}</ul>
    </section>
    </div>

    <section class="block services" aria-labelledby="h-serv">
      <h2 id="h-serv">Como posso ajudar</h2>
      <article class="service sun">
        <div>
          <h3>Mentoria de carreira</h3>
          <p>Tiro suas dúvidas sobre a área e ajudo a planejar os estudos e as metas para você chegar lá.</p>
        </div>
        <dl>
          <div><dt>Duração</dt><dd>30 minutos</dd></div>
          <div><dt>Preço</dt><dd>Grátis</dd></div>
          <div><dt>Horário premium</dt><dd>${fMoney(S.prices.premium)}</dd></div>
        </dl>
        <a class="btn primary" href="#/agendar/mentoria">Ver horários da mentoria</a>
      </article>
      <article class="service">
        <div>
          <h3>Aula particular</h3>
          <p>Você escolhe o tema e a gente estuda junto, no seu ritmo. Prefere presencial? <a href="mailto:${CONTACT}">Combine por e-mail</a>.</p>
        </div>
        <dl>
          <div><dt>Duração</dt><dd>1, 2 ou 3 horas</dd></div>
          <div><dt>Preço</dt><dd>${fMoney(S.prices.aula)} por hora</dd></div>
          <div><dt>Pagamento</dt><dd>Pix</dd></div>
        </dl>
        <a class="btn" href="#/agendar/aula">Ver horários da aula</a>
      </article>
    </section>

    <section class="block" aria-labelledby="h-how">
      <h2 id="h-how">Como funciona</h2>
      <ol class="how-it">
        <svg class="trail" viewBox="0 0 1000 56" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M22 50C100 0 288 0 366 50C444 0 631 0 709 50C770 14 860 4 948 24" /></svg>
        <span class="trail-end" aria-hidden="true">${fireflyMark}</span>
        <li><b>1</b><h3>Escolha o horário</h3><p>Você vê na hora o que está livre, grátis ou premium.</p></li>
        <li><b>2</b><h3>Conte sobre você</h3><p>Um formulário curto, sem criar conta nem senha.</p></li>
        <li><b>3</b><h3>Receba o link</h3><p>A confirmação e o link do Google Meet chegam por e-mail.</p></li>
      </ol>
    </section>

    <section class="block about night bleed" aria-labelledby="h-about">
      <img class="photo" src="victor.jpg" width="200" height="200" alt="Victor sorrindo, com um microfone à frente" />
      <div>
        <h2 id="h-about">Oi, eu sou o Victor</h2>
        <p>Sou instrutor de programação e desenvolvedor web. Me apaixonei por educação durante a minha jornada e quero trazer cada vez mais pessoas para a área, sempre de forma sincera, mostrando o que realmente acontece nos bastidores, sem falsas promessas.</p>
        <dl class="since">
          <div><dt>Ensino programação desde</dt><dd>2014</dd></div>
          <div><dt>Desenvolvo para a web desde</dt><dd>2019</dd></div>
        </dl>
      </div>
    </section>

    <section class="block split faq" aria-labelledby="h-faq">
      <h2 id="h-faq">Perguntas frequentes</h2>
      <div>
      ${[
        [
          'A mentoria é grátis mesmo?',
          'Sim. Você pode ter uma mentoria grátis marcada por vez, e uma a cada 15 dias.',
        ],
        [
          'O que é o horário premium?',
          `É a mesma mentoria de 30 minutos, em horários mais disputados. Custa ${fMoney(S.prices.premium)}.`,
        ],
        [
          'Posso cancelar ou mudar o horário?',
          'Pode, até 24 horas antes. Se você pagou, o valor volta inteiro por Pix. Depois desse prazo, não há reembolso nem troca de horário.',
        ],
        [
          'Também tem encontro presencial?',
          `Tem, mas não por aqui: este site agenda só encontros online. Para combinar um presencial, escreva para <a href="mailto:${CONTACT}">${CONTACT}</a>.`,
        ],
        [
          'E se eu me atrasar?',
          'Há uma tolerância de até 5 minutos. Ela também vale para mim, que posso estar terminando outra mentoria.',
        ],
        [
          'Preciso instalar alguma coisa?',
          'Não no computador: o encontro é pelo Google Meet, no navegador. No celular, use o aplicativo do Google Meet.',
        ],
      ]
        .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
        .join('')}
      </div>
    </section>
    <footer class="foot night bleed">
      ${grass('far', 132, 7)}
      ${grass('near', 84, 23)}
      ${fireflies()}
      <h2>Vamos conversar?</h2>
      <p>${free ? `O próximo horário grátis é ${fDay(free.start).toLowerCase()}, às ${fTime(free.start)}.` : 'Escolha o horário que funciona melhor para você.'}</p>
      <a class="btn primary" href="#/agendar/mentoria">Escolher meu horário</a>
      ${footEnd()}
    </footer>`,
    { home: true }
  );
}

/* ---------- 2. escolha de horário (3 variações) ---------- */
function pickerContext(route) {
  if (route.name === 'remarcar') {
    const b = getBooking(route.id);
    return { b, service: b.service, dur: b.dur, kind: b.kind, ignoreId: b.id };
  }
  const service = S.draft.service;
  return { service, dur: service === 'aula' ? S.draft.hours * 60 : 30 };
}

const slotBtn = (s, dur) => {
  if (s.mine)
    return `<a class="slot own" href="#/gerenciar/${s.mine}"><strong>${fTime(s.start)}</strong><small>Seu horário</small></a>`;
  const on = S.draft.slot?.start === s.start;
  const price = priceOf(s.kind, dur);
  const label = s.kind === 'aula' ? `até ${fTime(s.start + dur * MIN)}` : fPrice(price);
  return `<button class="slot ${s.kind}" data-act="slot" data-k="s${s.start}" data-start="${s.start}" data-kind="${s.kind}" aria-pressed="${on}">
    <strong>${fTime(s.start)}</strong><small>${label}</small></button>`;
};

/* Dia inicial: o primeiro com horário livre, não o que só tem o encontro da pessoa. */
const firstDay = (days) =>
  ([...days].find(([, list]) => list.some((s) => !s.mine)) || [...days][0] || [null])[0];

/* Ao navegar por mês ou semana, o dia escolhido acompanha o período à vista. */
function followView(days, from, to) {
  if (!S.pick.follow) return;
  S.pick.follow = false;
  const seen = new Map([...days].filter(([day]) => day >= from && day < to));
  if (seen.size && !seen.has(S.pick.day)) S.pick.day = firstDay(seen);
}

const groupByDay = (slots) => {
  const map = new Map();
  slots.forEach((s) => map.set(s.day, [...(map.get(s.day) || []), s]));
  return map;
};

const filterBar = () => `
  <div class="seg" role="group" aria-label="Tipo de horário">
    ${[
      ['all', 'Todos'],
      ['free', 'Grátis'],
      ['premium', `Premium, ${fMoney(S.prices.premium)}`],
    ]
      .map(
        ([k, l]) =>
          `<button data-act="filter" data-k="f${k}" data-v="${k}" aria-pressed="${S.pick.filter === k}">${l}</button>`
      )
      .join('')}
  </div>`;

function viewPicker(route) {
  const ctx = pickerContext(route);
  const { b, service, dur } = ctx;
  const moving = Boolean(b);
  // Quem já tem uma grátis marcada só pode escolher horário pago.
  const onlyPaid = service === 'mentoria' && !moving && hasOpenFree();
  if (onlyPaid) S.pick.filter = 'premium';
  const choosesKind = service === 'mentoria' && !moving;
  const kind = ctx.kind || (choosesKind && S.pick.filter !== 'all' ? S.pick.filter : null);
  const everything = getSlots({ ...ctx, kind: onlyPaid ? 'premium' : ctx.kind });
  const own = moving
    ? []
    : myBookings().map((m) => ({
        start: m.start,
        day: startOfDay(m.start),
        kind: m.kind,
        mine: m.id,
      }));
  const slots = [...(kind ? everything.filter((s) => s.kind === kind) : everything), ...own].sort(
    (a, z) => a.start - z.start
  );
  const body = { A: variantMonth, B: variantList, C: variantWeek }[S.variant];
  const sel = S.draft.slot;

  const title = moving
    ? 'Escolha o novo horário'
    : service === 'aula'
      ? 'Quando vai ser a sua aula?'
      : 'Quando vamos conversar?';

  return studentShell(`
    ${moving ? `<a class="back" href="#/gerenciar/${b.id}">Voltar</a>` : steps('Horário')}
    <h1 tabindex="-1">${title}</h1>
    <p class="sub">${
      moving
        ? `Hoje está marcado para ${fDay(b.start).toLowerCase()}, às ${fTime(b.start)}.`
        : `${service === 'aula' ? 'Aula particular' : 'Mentoria de carreira, 30 minutos'}, pelo Google Meet.`
    } Horário de Brasília.</p>
    ${
      service === 'aula' && !moving
        ? `<div class="field"><span class="label" id="l-h">Duração da aula</span>
          <div class="seg" role="group" aria-labelledby="l-h">${[1, 2, 3]
            .map(
              (h) =>
                `<button data-act="hours" data-k="h${h}" data-v="${h}" aria-pressed="${S.draft.hours === h}">${h}h, ${fMoney(S.prices.aula * h)}</button>`
            )
            .join('')}</div></div>`
        : ''
    }
    ${
      S.pick.minFree
        ? `<p class="note">Mostrando horários grátis a partir de ${fDate(S.pick.minFree)}, quando você poderá agendar de novo.</p>`
        : ''
    }
    ${moving ? '' : myBanner()}
    ${onlyPaid ? `<p class="note">Dá para ter uma mentoria grátis por vez. Para conversar antes ou de novo, escolha um horário premium, por ${fMoney(S.prices.premium)}.</p>` : ''}
    ${everything.length ? body({ slots, own, dur, everything, choosesKind, onlyPaid }) : noSlotsBox(service, moving)}
    ${
      sel
        ? `<div class="pickbar"><i class="pick-light" aria-hidden="true"></i><div>
            <strong>${fDay(sel.start)}, ${fTime(sel.start)}</strong>
            <span>${moving ? 'Sem custo para mudar' : sel.kind === 'aula' ? `${fDur(dur)}, ${fMoney(priceOf('aula', dur))}` : `${KIND[sel.kind]}${sel.kind === 'premium' ? `, ${fMoney(S.prices.premium)}` : ''}`}</span>
          </div><button class="btn primary" data-act="${moving ? 'move' : 'toForm'}" data-id="${b?.id || ''}" data-k="go">${moving ? 'Confirmar novo horário' : 'Continuar'}</button></div>`
        : ''
    }`);
}

const noSlotsBox = (service, moving) =>
  noticeBox(
    'vazia',
    `<h2>Nenhum horário livre nos próximos 30 dias</h2>
    <p>${moving ? 'Seu horário atual continua marcado.' : 'Novos horários aparecem aqui todos os dias. Volte em breve ou veja a outra opção de encontro.'}</p>
    ${
      moving
        ? ''
        : `<a class="btn" href="#/agendar/${service === 'aula' ? 'mentoria' : 'aula'}">Ver ${service === 'aula' ? 'mentoria' : 'aula particular'}</a>`
    }`
  );

const dayCount = (list) => {
  const n = list.filter((s) => !s.mine).length;
  return `${n} ${n === 1 ? 'horário' : 'horários'}${n < list.length ? ', seu encontro é neste dia' : ''}`;
};

/* Variação A: calendário do mês + horários do dia */
function variantMonth({ slots, own, dur, choosesKind, onlyPaid }) {
  const days = groupByDay(slots);
  const now = new Date();
  if (!days.has(S.pick.day)) {
    S.pick.day = firstDay(days);
    if (S.pick.day) S.pick.month = (new Date(S.pick.day).getMonth() - now.getMonth() + 12) % 12;
  }
  const base = new Date(now.getFullYear(), now.getMonth() + S.pick.month, 1);
  followView(days, base.getTime(), new Date(base.getFullYear(), base.getMonth() + 1, 1).getTime());
  const lastMonth = new Date(Date.now() + RULES.maxAdvance);
  const maxMonth =
    (lastMonth.getFullYear() - now.getFullYear()) * 12 + lastMonth.getMonth() - now.getMonth();
  const total = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: base.getDay() }, () => '<span></span>');
  for (let d = 1; d <= total; d++) {
    const t = new Date(base.getFullYear(), base.getMonth(), d).getTime();
    const list = days.get(t);
    const kinds = list ? [...new Set(list.map((s) => (s.mine ? 'own' : s.kind)))] : [];
    cells.push(
      list
        ? `<button class="day" data-act="day" data-k="d${t}" data-v="${t}" aria-pressed="${S.pick.day === t}"
            aria-label="${fDay(t)}, ${dayCount(list)}">${d}<span class="marks">${kinds
              .map((k) => `<i class="${k}"></i>`)
              .join('')}</span></button>`
        : `<span class="day off">${d}</span>`
    );
  }
  const chosen = days.get(S.pick.day) || [];
  return `
    ${choosesKind && !onlyPaid ? filterBar() : ''}
    <div class="month">
      <section class="panel" aria-label="Calendário">
        <div class="cal-head">
          <button class="icon" data-act="month" data-k="m-" data-v="-1" aria-label="Mês anterior" ${S.pick.month === 0 ? 'disabled' : ''}>&lsaquo;</button>
          <h2>${cap(fmt(base, { month: 'long', year: 'numeric' }))}</h2>
          <button class="icon" data-act="month" data-k="m+" data-v="1" aria-label="Próximo mês" ${S.pick.month >= maxMonth ? 'disabled' : ''}>&rsaquo;</button>
        </div>
        <div class="cal-grid">
          ${WEEKDAYS.map((w) => `<span class="dow">${w.slice(0, 3)}</span>`).join('')}${cells.join('')}
        </div>
        ${choosesKind || own.length ? `<p class="legend">${choosesKind && !onlyPaid ? '<span><i class="free"></i> Grátis</span>' : ''}${choosesKind ? `<span><i class="premium"></i> Premium</span>` : ''}${own.length ? '<span><i class="own"></i> Seu encontro</span>' : ''}</p>` : ''}
      </section>
      <section aria-live="polite">
        <h2>${S.pick.day ? fDay(S.pick.day) : 'Nenhum horário deste tipo'}</h2>
        <div class="slots">${chosen.map((s) => slotBtn(s, dur)).join('')}</div>
      </section>
    </div>`;
}

/* Variação B: lista corrida, sem calendário */
function variantList({ slots, dur, choosesKind, onlyPaid }) {
  const days = [...groupByDay(slots)];
  return `
    ${choosesKind && !onlyPaid ? filterBar() : ''}
    <div class="daylist">
      ${
        days
          .slice(0, S.pick.more)
          .map(
            ([day, list]) => `
        <section class="dayrow">
          <h2><span>${cap(fWeekday(day))}</span><small>${fDate(day)}</small></h2>
          <div class="slots">${list.map((s) => slotBtn(s, dur)).join('')}</div>
        </section>`
          )
          .join('') || '<p>Nenhum horário deste tipo nos próximos 30 dias.</p>'
      }
    </div>
    ${days.length > S.pick.more ? '<button class="btn" data-act="more" data-k="more">Mostrar mais dias</button>' : ''}`;
}

/* Variação C: primeiro grátis ou premium, depois a semana */
function variantWeek({ slots, own, everything, dur, choosesKind, onlyPaid }) {
  let list = slots;
  let doors = '';
  if (choosesKind) {
    if (S.pick.filter === 'all') S.pick.filter = 'free';
    list = [...everything.filter((s) => s.kind === S.pick.filter), ...own].sort(
      (a, z) => a.start - z.start
    );
    doors = `<div class="doors" role="group" aria-label="Tipo de horário">${['free', 'premium']
      .map((k) => {
        const first = everything.find((s) => s.kind === k);
        return `<button class="door" data-act="filter" data-k="f${k}" data-v="${k}" aria-pressed="${S.pick.filter === k}" ${k === 'free' && onlyPaid ? 'disabled' : ''}>
          <span class="door-top"><strong>${k === 'free' ? 'Grátis' : 'Premium'}</strong><b>${fMoney(priceOf(k, 30))}</b></span>
          <span>${k === 'free' ? 'Uma a cada 15 dias' : 'Horários mais disputados, sem limite'}</span>
          <small>${k === 'free' && onlyPaid ? 'Você já tem uma marcada' : first ? `Primeiro horário: ${fWeekday(first.start)}, ${fShort(first.start)}` : 'Sem horários agora'}</small>
        </button>`;
      })
      .join('')}</div>`;
  }
  const days = groupByDay(list);
  const today = startOfDay(Date.now());
  if (!days.has(S.pick.day)) {
    S.pick.day = firstDay(days);
    if (S.pick.day) S.pick.week = Math.floor(Math.round((S.pick.day - today) / DAY) / 7);
  }
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, S.pick.week * 7 + i));
  followView(days, week[0], addDays(week[0], 7));
  const chosen = days.get(S.pick.day) || [];
  const periods = [
    ['Manhã', 0, 12],
    ['Tarde', 12, 18],
    ['Noite', 18, 24],
  ];
  return `
    ${doors}
    <div class="weekbar">
      <button class="icon" data-act="week" data-k="w-" data-v="-1" aria-label="Semana anterior" ${S.pick.week === 0 ? 'disabled' : ''}>&lsaquo;</button>
      <div class="week">${week
        .map((t) => {
          const list = days.get(t) || [];
          const n = list.length;
          return `<button class="wday" data-act="day" data-k="d${t}" data-v="${t}" aria-pressed="${S.pick.day === t}" ${n ? '' : 'disabled'}
            aria-label="${fDay(t)}, ${dayCount(list)}"><small>${fWeekday(t).slice(0, 3)}</small><strong>${new Date(t).getDate()}</strong>${list.some((s) => s.mine) ? '<i class="own"></i>' : ''}</button>`;
        })
        .join('')}</div>
      <button class="icon" data-act="week" data-k="w+" data-v="1" aria-label="Próxima semana" ${S.pick.week >= 4 ? 'disabled' : ''}>&rsaquo;</button>
    </div>
    <h2>${S.pick.day ? fDay(S.pick.day) : 'Nenhum horário deste tipo'}</h2>
    ${periods
      .map(([name, a, z]) => {
        const p = chosen.filter((s) => {
          const h = new Date(s.start).getHours();
          return h >= a && h < z;
        });
        return p.length
          ? `<section class="period"><h3>${name}</h3><div class="slots">${p.map((s) => slotBtn(s, dur)).join('')}</div></section>`
          : '';
      })
      .join('')}`;
}

/* ---------- 3. formulário ---------- */
const errorOf = (k) =>
  S.draft.errors[k] ? `<span class="error" id="e-${k}">${S.draft.errors[k]}</span>` : '';
const aria = (k) => (S.draft.errors[k] ? `aria-invalid="true" aria-describedby="e-${k}"` : '');
const input = (k, label, attrs = '') => `
  <div class="field"><label for="i-${k}">${label}</label>
    <input id="i-${k}" data-k="i-${k}" data-model="${k}" value="${esc(S.draft.form[k])}" ${attrs} ${aria(k)} />${errorOf(k)}</div>`;
const radios = (k, label, options) => `
  <fieldset class="field" ${aria(k)}><legend>${label}</legend><div class="choices">${options
    .map(
      (o, i) =>
        `<label class="choice"><input type="radio" id="${i ? `r-${k}${i}` : `i-${k}`}" name="${k}" data-model="${k}" value="${o}" ${S.draft.form[k] === o ? 'checked' : ''} /><span>${o}</span></label>`
    )
    .join('')}</div>${errorOf(k)}</fieldset>`;

function summary() {
  const { slot, service, hours } = S.draft;
  const dur = service === 'aula' ? hours * 60 : 30;
  return `<aside class="panel summary night">
    <h2>${KIND[slot.kind]}</h2>
    <p class="when">${fDay(slot.start)}<br /><strong>${fTime(slot.start)} às ${fTime(slot.start + dur * MIN)}</strong></p>
    <p class="price">${fPrice(priceOf(slot.kind, dur))}</p>
    <a class="link" href="#/agendar/${service}" data-act="keepSlot">Trocar horário</a>
  </aside>`;
}

function viewForm() {
  const { service, slot, form } = S.draft;
  return studentShell(`
    ${steps('Seus dados')}
    <h1 tabindex="-1">Conte um pouco sobre você</h1>
    <div class="two">
      <form data-form="booking" novalidate>
        ${input('name', 'Nome', 'autocomplete="name"')}
        ${input('email', 'E-mail', 'type="email" autocomplete="email" inputmode="email"')}
        <p class="hint">A confirmação e o link do encontro vão para este e-mail.</p>
        ${
          service === 'aula'
            ? `<div class="field"><label for="i-tema">O que você quer aprender nesta aula?</label>
              <textarea id="i-tema" data-k="i-tema" data-model="tema" rows="3" ${aria('tema')}>${esc(form.tema)}</textarea>${errorOf('tema')}</div>`
            : `${radios('momento', 'Em que momento da carreira você está?', MOMENTS)}
              ${radios('primeira', 'É sua primeira vez nesta mentoria?', ['Sim', 'Não'])}
              <div class="field"><label for="i-origem">Como você ficou sabendo destes encontros?</label>
                <select id="i-origem" data-k="i-origem" data-model="origem" ${aria('origem')}>
                  <option value="">Escolha uma opção</option>
                  ${SOURCES.map((o) => `<option ${form.origem === o ? 'selected' : ''}>${o}</option>`).join('')}
                </select>${errorOf('origem')}</div>
              <div class="field"><label for="i-motivacao">O que motivou você a agendar? <small>(opcional)</small></label>
                <textarea id="i-motivacao" data-k="i-motivacao" data-model="motivacao" rows="4">${esc(form.motivacao)}</textarea></div>`
        }
        <button class="btn primary wide" data-k="submit">${slot.kind === 'free' ? 'Confirmar mentoria' : 'Ir para o Pix'}</button>
      </form>
      ${summary()}
    </div>`);
}

/* ---------- 4. Pix ---------- */
const PIX_CODE = 'PIX-DE-EXEMPLO-FIREFLY-NAO-PAGAR-0001';
function fakeQr() {
  const n = 25;
  let seedN = 7;
  const rnd = () => (seedN = (seedN * 16807) % 2147483647) / 2147483647;
  const finder = (x, y) =>
    [
      [0, 0],
      [n - 7, 0],
      [0, n - 7],
    ].some(([a, b]) => x >= a - 1 && x < a + 8 && y >= b - 1 && y < b + 8);
  let r = '';
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++)
      if (rnd() > 0.52 && !finder(x, y) && !(y > 9 && y < 15 && x > 3 && x < 21))
        r += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
  const f = (x, y) =>
    `<path d="M${x} ${y}h7v7h-7zM${x + 1} ${y + 1}v5h5v-5z" fill-rule="evenodd"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  return `<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="QR code de exemplo"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/><g fill="#111">${r}${f(0, 0)}${f(18, 0)}${f(0, 18)}<text x="12.5" y="13.8" font-size="3.4" font-weight="600" text-anchor="middle">EXEMPLO</text></g></svg>`;
}

function viewPix() {
  const h = S.hold;
  if (h.expired)
    return studentShell(
      `${steps('Pix')}
      ${noticeBox(
        'tempo',
        `<h1 tabindex="-1">O tempo para pagar acabou</h1>
        <p>O horário de ${fDay(h.start).toLowerCase()}, às ${fTime(h.start)}, voltou para a agenda. Nada foi cobrado, e seus dados continuam preenchidos.</p>
        <div class="row"><button class="btn primary" data-act="retryPix">Tentar o mesmo horário</button>
        <button class="btn" data-act="otherSlot">Escolher outro horário</button></div>`
      )}`,
      { narrow: true }
    );
  if (h.paid)
    return studentShell(
      `${steps('Pix')}<div class="panel empty">${check}<h1 tabindex="-1">Pagamento recebido</h1><p>Confirmando o seu horário.</p></div>`,
      { narrow: true }
    );
  return studentShell(`
    ${steps('Pix')}
    <h1 tabindex="-1">Pague com Pix para confirmar</h1>
    <div class="two pix">
      <div>
        <div class="timer">
          <svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="20" /><circle cx="24" cy="24" r="20" class="run" id="ring" pathLength="100" /></svg>
          <p>Seu horário está reservado por <strong id="count">5:00</strong></p>
        </div>
        <button class="btn primary wide" data-act="copyPix" data-k="copy">Copiar código Pix</button>
        <ol class="how">
          <li>Abra o aplicativo do seu banco e entre em Pix.</li>
          <li>Escolha “Pix copia e cola” e cole o código, ou leia o QR code.</li>
          <li>Confirme o pagamento e volte aqui. A tela muda sozinha.</li>
        </ol>
        <div class="qrbox">${fakeQr()}</div>
        <p class="sr" aria-live="polite" id="pix-live"></p>
      </div>
      <aside class="panel summary night">
        <h2>${KIND[h.kind]}</h2>
        <p class="when">${fDay(h.start)}<br /><strong>${fTime(h.start)} às ${fTime(h.start + h.dur * MIN)}</strong></p>
        <p class="price">${fMoney(h.price)}</p>
        <button class="link" data-act="otherSlot">Trocar horário</button>
      </aside>
    </div>`);
}

/* ---------- 5. confirmação ---------- */
const check = `<svg class="check" viewBox="0 0 64 64" aria-hidden="true"><circle class="halo" cx="32" cy="32" r="30"/><circle class="core" cx="32" cy="32" r="22"/><path d="M22 33l7 7 13-15" pathLength="1"/></svg>`;

const details = (b, where = 'Google Meet, com o link no seu e‑mail') => `<dl class="facts">
    <div><dt>Encontro</dt><dd>${KIND[b.kind]}</dd></div>
    <div><dt>Data</dt><dd>${fDay(b.start)}</dd></div>
    <div><dt>Horário</dt><dd>${fTime(b.start)} às ${fTime(b.start + b.dur * MIN)} (Brasília)</dd></div>
    <div><dt>Onde</dt><dd>${where}</dd></div>
    <div><dt>Valor</dt><dd>${b.price ? `${fMoney(b.price)}, pago com Pix` : 'Grátis'}</dd></div>
  </dl>`;

function viewDone(route) {
  const b = getBooking(route.id);
  return studentShell(
    `${b.moved ? '' : steps('Pronto', b.price > 0)}
    <div class="scene">
    <section class="hero arrive">
      ${grass('far', 132, 7)}
      ${grass('near', 84, 23)}
      <div class="hero-text done">${check}
      <h1 tabindex="-1">${b.moved ? 'Horário alterado' : 'Está marcado'}</h1>
      <p class="sub">Enviamos os detalhes para <strong>${esc(b.email)}</strong>.</p>
      <p class="hint">Não encontrou o e‑mail? Confira também a caixa de spam.</p>
      </div>
      <div class="next night">
        ${fireflies()}
        ${details(b)}
        <div class="row">
      <a class="btn" href="#/gerenciar/${b.id}">Mudar ou cancelar</a>
      <a class="btn" href="#/email/${b.id}">Ver o e-mail enviado</a>
        </div>
      </div>
    </section>
    <div class="dusk night bleed" aria-hidden="true">${fireflies()}</div>
    </div>`,
    { narrow: true, garden: true, foot: HELP }
  );
}

/* ---------- 6. prévia do e-mail ---------- */
function viewEmail(route) {
  const b = getBooking(route.id);
  return studentShell(
    `<h1 tabindex="-1" class="small">Prévia do e-mail de confirmação</h1>
    <div class="mail">
      <div class="mail-head"><p><b>De:</b> Firefly</p><p><b>Para:</b> ${esc(b.email)}</p>
        <p><b>Assunto:</b> Está marcado: ${fShort(b.start)} às ${fTime(b.start)}</p></div>
      <div class="mail-body">
        ${wordmark}
        <p>Oi, ${esc(b.name.split(' ')[0])}!</p>
        <p>Nosso encontro está marcado. No dia, entre pelo link do Google Meet que está abaixo.</p>
        ${details(b, 'meet.google.com/exemplo')}
        <p>Imprevisto? <a href="#/gerenciar/${b.id}">Mude ou cancele o horário</a> até 24 horas antes.</p>
        <p>Até lá,<br />Victor</p>
      </div>
    </div>`,
    { narrow: true, foot: HELP }
  );
}

/* ---------- 7. gerenciar ---------- */
function viewManage(route) {
  const b = getBooking(route.id);
  const canceled = b.status.startsWith('canceled');
  const late = b.start - Date.now() < RULES.cancelLimit;
  let extra;
  if (canceled) {
    const refund = b.refund
      ? `Os ${fMoney(b.price)} voltam por Pix para a conta que fez o pagamento.`
      : b.price
        ? 'O cancelamento foi feito com menos de 24 horas, por isso não há reembolso.'
        : 'Nada foi cobrado.';
    extra = `<p>${refund}</p><a class="btn primary" href="#/agendar/${b.service}">Agendar outro horário</a>`;
  } else if (b.status !== 'confirmed' || b.start < Date.now()) {
    extra = `<p>Este encontro já aconteceu.</p><a class="btn primary" href="#/agendar/${b.service}">Agendar outro horário</a>`;
  } else {
    extra = `
      ${late ? `<p class="note">Faltam menos de 24 horas, então não dá mais para mudar o horário.${b.price ? ' Se cancelar agora, o valor não será devolvido.' : ''}</p>` : ''}
      <div class="row">
        ${late ? '' : `<a class="btn primary" href="#/remarcar/${b.id}">Mudar horário</a>`}
        <button class="btn danger" data-act="askCancel" data-id="${b.id}">Cancelar encontro</button>
      </div>`;
  }
  return studentShell(
    `<h1 tabindex="-1">${canceled ? 'Encontro cancelado' : 'Seu encontro'}</h1>
    <div class="panel ${canceled ? 'is-off' : 'night'}">${details(b)}</div>${extra}`,
    { narrow: true, foot: HELP }
  );
}

/* ---------- 8. avisos ---------- */
function viewNotice() {
  const n = S.notice;
  const premium = `<button class="btn primary" data-act="goPremium">Ver horários premium</button>`;
  const copy = {
    faltas: {
      h: 'Os horários grátis estão pausados para você',
      p: `Foram ${RULES.maxNoShows} faltas em mentorias grátis. Você ainda pode agendar um horário premium por ${fMoney(S.prices.premium)}. Se houve um engano, responda a qualquer e-mail que enviamos.`,
      b: premium,
    },
    aberta: {
      h: 'Você já tem uma mentoria grátis marcada',
      p: `Os detalhes estão no seu e-mail. Dá para ter uma grátis por vez. Para conversar antes, escolha um horário premium por ${fMoney(S.prices.premium)}.`,
      b: `${premium}<a class="btn" href="#/email/${n.booking?.id}">Reenviar o link por e-mail</a>`,
    },
    intervalo: {
      h: 'Ainda não deu o intervalo de 15 dias',
      p: `É uma mentoria grátis a cada 15 dias. A sua próxima pode ser a partir de ${n.from ? fDate(n.from) : ''}, ou antes disso em horário premium, por ${fMoney(S.prices.premium)}.`,
      b: `<button class="btn primary" data-act="goFreeLater">Ver grátis a partir de ${n.from ? fShort(n.from) : ''}</button><button class="btn" data-act="goPremium">Ver horários premium</button>`,
    },
  }[n.type];
  return studentShell(
    noticeBox(
      n.type,
      `<h1 tabindex="-1">${copy.h}</h1><p>${copy.p}</p><div class="row">${copy.b}</div>`
    ),
    { narrow: true }
  );
}
